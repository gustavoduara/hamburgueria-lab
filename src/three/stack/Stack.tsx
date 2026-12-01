import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import type { Layer } from '../../burger/layers'
import { hashString } from '../../lib/random'
import { useActivity } from '../activity'
import type { Transfer } from '../griddle/useCooking'
import Ingredient from '../ingredients/Ingredient'
import { SAUCE_TOTAL } from '../ingredients/Sauce'
import { clamp, easeInOutCubic, easeOutBack, now } from '../time'
import type { ViewState } from '../view'
import { markStageBusy } from '../../stage/stageClock'
import { layoutStack } from './layout'
import { dropFrom, rest, retarget, sample, squash, type Impact, type Motion } from './motion'

const DROP_HEIGHT = 2.6
const FALL_TIME = Math.sqrt((2 * DROP_HEIGHT) / 26) // até a primeira batida
const STAGGER = 0.36 // intervalo entre camadas quando várias chegam juntas
const SLIDE_TIME = 0.55
const SLIDE_FROM = 2.8
const EXIT_TIME = 0.42
const SETTLE_DELAY = 0.16 // os de cima esperam a camada que saiu abrir caminho
const TRANSFER_TIME = 0.95
const UP = new Vector3(0, 1, 0)
const local = new Vector3()

type EntryKind = 'drop' | 'slide' | 'transfer' | 'pour' | 'instant'
type Entry = { kind: EntryKind; at: number }

type ItemProps = {
  layer: Layer
  base: number
  entry: Entry
  transfer?: Transfer
  settleAfter: number
  delay: number // na vista separada, cada camada sai um pouco depois da de baixo
  view: ViewState
  order: number
  pourTime: (id: string, notBefore: number) => number
}

// Uma camada da pilha: entra caindo (ou deslizando, ou vindo da chapa), quica de leve,
// e se acomoda quando alguém sai de baixo dela.
function StackItem({ layer, base, entry, transfer, settleAfter, delay, view, order, pourTime }: ItemProps) {
  const group = useRef<Group>(null)
  const activity = useActivity()
  const spin = useMemo(() => (hashString(layer.id) % 2 ? 1 : -1) * (1.4 + (hashString(layer.id) % 7) / 10), [layer.id])

  const motion = useRef<Motion | null>(null)
  const impact = useRef<Impact | null>(null)
  const pending = useRef<{ target: number; at: number } | null>(null)
  const lastBase = useRef(base)
  if (!motion.current) motion.current = entry.kind === 'drop' ? dropFrom(DROP_HEIGHT, base, entry.at) : rest(base)
  if (base !== lastBase.current) {
    pending.current = { target: base, at: (base < lastBase.current ? Math.max(now(), settleAfter) : now()) + delay }
    lastBase.current = base
  }

  // Queijo derrete depois de cair; molho espera a vez da sua bisnaga.
  const meltFrom = useMemo(() => {
    if (entry.kind === 'instant' || entry.kind === 'transfer') return null
    if (layer.kind === 'sauce') return pourTime(layer.id, entry.at)
    return entry.kind === 'drop' ? entry.at + FALL_TIME : entry.at
  }, [entry, layer.kind, layer.id, pourTime])

  useFrame(() => {
    const node = group.current
    if (!node) return
    const t = now()
    if (pending.current && t >= pending.current.at) {
      motion.current = retarget(motion.current!, pending.current.target, pending.current.at)
      pending.current = null
    }
    if (pending.current) activity.wake(0.3)

    let x = 0
    let z = 0
    let y: number
    let turn = 0

    if (transfer && t - transfer.start < TRANSFER_TIME) {
      // arco da chapa até o pão (a chapa não gira junto com o prato giratório)
      const k = (t - transfer.start) / TRANSFER_TIME
      local.copy(transfer.from).applyAxisAngle(UP, -view.yaw)
      const e = easeInOutCubic(clamp(k))
      x = local.x * (1 - e)
      z = local.z * (1 - e)
      y = local.y + (base - local.y) * e + Math.sin(Math.PI * clamp(k)) * 1.6
      activity.wake(0.3)
      node.visible = true
    } else {
      if (transfer && !impact.current) impact.current = { time: transfer.start + TRANSFER_TIME, speed: 6 }
      const s = sample(motion.current!, t)
      if (s.impact) impact.current = s.impact
      y = s.y
      if (!s.done) activity.wake(0.3)
      // esperando a vez na montagem: ainda não aparece
      node.visible = !(entry.kind === 'drop' || entry.kind === 'slide') || t >= entry.at
      if (entry.kind === 'drop' && t < entry.at + FALL_TIME) turn = spin * (entry.at + FALL_TIME - t)
      if (entry.kind === 'slide') {
        const k = clamp((t - entry.at) / SLIDE_TIME)
        x = SLIDE_FROM * (1 - easeOutBack(k, 1.2))
        if (k < 1) activity.wake(0.3)
      }
    }

    const s = squash(impact.current, t)
    if (s !== 0) activity.wake(0.2)
    node.position.set(x, y, z)
    node.rotation.y = turn
    node.scale.set(1 + s * 0.45, 1 - s, 1 + s * 0.45)
  })

  return (
    <group ref={group} position-y={base} visible={entry.kind !== 'drop' && entry.kind !== 'slide'}>
      <Ingredient layer={layer} meltFrom={meltFrom} order={order} />
    </group>
  )
}

type Exit = { layer: Layer; base: number; start: number; top: boolean; order: number }

// Camada que acabou de sair: some pela lateral (ou para cima, se era a de cima).
function ExitingItem({ exit }: { exit: Exit }) {
  const group = useRef<Group>(null)
  const activity = useActivity()
  useFrame(() => {
    const node = group.current
    if (!node) return
    const k = clamp((now() - exit.start) / EXIT_TIME)
    const e = k * k
    if (k < 1) activity.wake(0.2)
    node.visible = k < 1
    node.position.set(exit.top ? 0 : e * 3, exit.base + e * (exit.top ? 1.6 : 0.4), 0)
    const scale = 1 - e * 0.7
    node.scale.set(scale, scale, scale)
  })
  return (
    <group ref={group} position-y={exit.base}>
      <Ingredient layer={exit.layer} meltFrom={null} order={exit.order} />
    </group>
  )
}

type Props = {
  layers: Layer[]
  exploded: boolean
  hold: boolean
  settled: boolean
  transfers: Map<string, Transfer>
  view: ViewState
  instant: boolean
}

// Empilha as camadas sobre a tábua, cada uma começando onde a de baixo termina.
export default function Stack({ layers, exploded, hold, settled, transfers, view, instant }: Props) {
  const memory = useRef({
    entries: new Map<string, Entry>(),
    known: new Map<string, { layer: Layer; base: number; top: boolean; order: number }>(),
    exits: new Map<string, Exit>(),
    settleAfter: 0,
    exploded,
    explodeChangedAt: -Infinity,
  })
  const pours = useRef(new Map<string, number>())
  const lastPour = useRef(0)
  const [, refresh] = useReducer((value: number) => value + 1, 0)
  const m = memory.current
  const t = now()
  // Primeira montagem com a tela de carregamento aberta: espera, para ninguém cair escondido.
  const waiting = hold && !settled && m.entries.size === 0 && m.known.size === 0
  // cena recriada: o que já existia aparece no lugar, sem cair de novo
  const firstPass = m.entries.size === 0 && m.known.size === 0

  // posição de cada camada (empilhada ou separada) e ordem das fatias de queijo
  const { placed } = layoutStack(waiting ? [] : layers, exploded)
  if (m.exploded !== exploded) {
    m.exploded = exploded
    m.explodeChangedAt = t
  }
  // ao separar, sobe primeiro a de cima; ao juntar, desce primeiro a de baixo
  const cascade = (index: number) =>
    t - m.explodeChangedAt < 0.05 ? (exploded ? (placed.length - 1 - index) * 0.045 : index * 0.035) : 0

  // Quem saiu ganha uma animação de saída; quem ficou por cima espera e se acomoda.
  const ids = new Set(layers.map((layer) => layer.id))
  for (const [id, info] of m.known) {
    if (ids.has(id) || m.exits.has(id)) continue
    m.exits.set(id, { layer: info.layer, base: info.base, start: t, top: info.top, order: info.order })
    m.settleAfter = t + SETTLE_DELAY
    m.entries.delete(id)
    pours.current.delete(id)
  }

  // Quem chegou: cai por cima, ou desliza para dentro se já existe coisa acima dele.
  let arrivals = 0
  placed.forEach(({ layer }, index) => {
    if (m.entries.has(layer.id)) return
    const owner = layer.kind === 'cheese' ? `patty-${layer.patty}` : layer.id
    const fromGriddle = transfers.has(owner) && (transfers.get(owner)?.start ?? 0) > t - 0.5
    const covered = placed.slice(index + 1).some((other) => m.entries.has(other.layer.id))
    let kind: EntryKind = instant || (settled && firstPass) ? 'instant' : fromGriddle ? 'transfer' : covered ? 'slide' : 'drop'
    if (kind === 'drop' && layer.kind === 'sauce') kind = 'pour'
    const at = kind === 'slide' ? t + SETTLE_DELAY : kind === 'drop' || kind === 'pour' ? t + arrivals++ * STAGGER : t
    m.entries.set(layer.id, { kind, at })
  })

  if (arrivals) markStageBusy(arrivals * STAGGER + FALL_TIME + 0.6)

  m.known = new Map(placed.map(({ layer, base, order }, i) => [layer.id, { layer, base, order, top: i === placed.length - 1 }]))

  // limpa as saídas que já terminaram
  useEffect(() => {
    if (!m.exits.size) return
    const timer = setTimeout(() => {
      const limit = now() - EXIT_TIME
      for (const [id, exit] of m.exits) if (exit.start < limit) m.exits.delete(id)
      refresh()
    }, EXIT_TIME * 1000 + 60)
    return () => clearTimeout(timer)
  })

  // Fila das bisnagas: a segunda começa quando a primeira termina. Guardar por id deixa a
  // conta igual mesmo se o React desenhar o componente duas vezes.
  const pourTime = useCallback(
    (id: string, notBefore: number) => {
      let start = pours.current.get(id)
      if (start === undefined) {
        start = Math.max(notBefore, lastPour.current)
        lastPour.current = start + SAUCE_TOTAL
        pours.current.set(id, start)
        view.pouringUntil = Math.max(view.pouringUntil, lastPour.current)
        markStageBusy(lastPour.current - now())
      }
      return start
    },
    [view],
  )

  return (
    <group>
      {placed.map(({ layer, base, order, index }) => {
        let transfer: Transfer | undefined
        if (layer.kind === 'patty') transfer = transfers.get(layer.id)
        else if (layer.kind === 'cheese') {
          // o queijo viaja junto, por cima da sua carne
          const carried = transfers.get(`patty-${layer.patty}`)
          const below = placed.find((item) => item.layer.id === `patty-${layer.patty}`)
          if (carried && below) transfer = { start: carried.start, from: carried.from.clone().setY(carried.from.y + base - below.base) }
        }
        const entry = m.entries.get(layer.id)!
        return (
          <StackItem
            key={layer.id}
            layer={layer}
            base={base}
            entry={entry}
            transfer={entry.kind === 'transfer' ? transfer : undefined}
            settleAfter={m.settleAfter}
            delay={cascade(index)}
            view={view}
            order={order}
            pourTime={pourTime}
          />
        )
      })}
      {[...m.exits.values()].map((exit) => (
        <ExitingItem key={`saindo-${exit.layer.id}-${exit.start}`} exit={exit} />
      ))}
    </group>
  )
}
