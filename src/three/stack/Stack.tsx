import { useCallback, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import type { Layer } from '../../burger/layers'
import { useActivity } from '../activity'
import { BOARD_TOP } from '../constants'
import type { Transfer } from '../griddle/useCooking'
import Ingredient from '../ingredients/Ingredient'
import { SAUCE_TOTAL } from '../ingredients/Sauce'
import { clamp, easeInOutCubic, now } from '../time'
import type { ViewState } from '../view'

const TRANSFER_TIME = 0.95
const UP = new Vector3(0, 1, 0)
const local = new Vector3()

type ItemProps = {
  layer: Layer
  base: number
  transfer?: Transfer
  view: ViewState
  order: number
  instant: boolean
  pourTime: (id: string) => number
}

// Uma camada da pilha. Se veio da chapa, faz o arco até o pão antes de assentar.
function StackItem({ layer, base, transfer, view, order, instant, pourTime }: ItemProps) {
  const group = useRef<Group>(null)
  const activity = useActivity()
  // O queijo derrete a partir de quando entra na pilha (vindo da chapa, já chega derretido).
  // Molhos novos esperam a vez: a segunda bisnaga começa quando a primeira termina.
  const arrived = useMemo(
    () => (instant ? 0 : layer.kind === 'sauce' ? pourTime(layer.id) : now()),
    [instant, layer.kind, layer.id, pourTime],
  )
  const meltFrom = transfer || instant ? null : arrived

  useFrame(() => {
    const node = group.current
    if (!node) return
    const t = transfer ? (now() - transfer.start) / TRANSFER_TIME : 1
    if (!transfer || t >= 1) {
      node.position.set(0, base, 0)
      return
    }
    activity.wake(0.3)
    // a chapa não gira junto com o burger: converte a posição dela para o prato giratório
    local.copy(transfer.from).applyAxisAngle(UP, -view.yaw)
    const e = easeInOutCubic(clamp(t))
    node.position.set(
      local.x * (1 - e),
      local.y + (base - local.y) * e + Math.sin(Math.PI * clamp(t)) * 1.6,
      local.z * (1 - e),
    )
  })

  return (
    <group ref={group} position-y={base}>
      <Ingredient layer={layer} meltFrom={meltFrom} order={order} />
    </group>
  )
}

type Props = { layers: Layer[]; transfers: Map<string, Transfer>; view: ViewState; instant: boolean }

// Empilha as camadas sobre a tábua, cada uma começando onde a de baixo termina.
export default function Stack({ layers, transfers, view, instant }: Props) {
  // Fila das bisnagas. Guardar por id deixa a conta igual mesmo se o React desenhar duas vezes.
  const pours = useRef(new Map<string, number>())
  const lastPour = useRef(0)
  for (const id of [...pours.current.keys()]) if (!layers.some((layer) => layer.id === id)) pours.current.delete(id)
  const pourTime = useCallback((id: string) => {
    let start = pours.current.get(id)
    if (start === undefined) {
      start = Math.max(now(), lastPour.current)
      lastPour.current = start + SAUCE_TOTAL
      pours.current.set(id, start)
      view.pouringUntil = lastPour.current
    }
    return start
  }, [view])
  let y = BOARD_TOP
  const pattyBase = new Map<number, number>()
  const cheeseCount = new Map<number, number>()
  return (
    <group>
      {layers.map((layer) => {
        const base = y
        y += layer.height
        let transfer: Transfer | undefined
        let order = 0
        if (layer.kind === 'cheese') {
          order = cheeseCount.get(layer.patty ?? 0) ?? 0
          cheeseCount.set(layer.patty ?? 0, order + 1)
        }
        if (layer.kind === 'patty') {
          pattyBase.set(layer.patty ?? 0, base)
          transfer = transfers.get(layer.id)
        } else if (layer.kind === 'cheese') {
          // o queijo viaja junto, por cima da sua carne
          const carried = transfers.get(`patty-${layer.patty}`)
          const below = pattyBase.get(layer.patty ?? 0)
          if (carried && below !== undefined) {
            transfer = { start: carried.start, from: carried.from.clone().setY(carried.from.y + base - below) }
          }
        }
        return (
          <StackItem
            key={layer.id}
            layer={layer}
            base={base}
            transfer={transfer}
            view={view}
            order={order}
            instant={instant}
            pourTime={pourTime}
          />
        )
      })}
    </group>
  )
}
