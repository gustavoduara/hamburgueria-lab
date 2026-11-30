import { useMemo, useRef } from 'react'
import { LAYER_HEIGHT } from '../../burger/layers'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, type Group, type Points } from 'three'
import type { Layer } from '../../burger/layers'
import { seededRandom } from '../../lib/random'
import { useActivity } from '../activity'
import { Cheese } from '../ingredients/Cheese'
import { PATTY_H, Patty, type PattyControl } from '../ingredients/Patty'
import { useDetail } from '../quality'
import { now } from '../time'
import { griddleGlowTexture, griddleTexture, smokeTexture } from './griddleTextures'
import { GRIDDLE_POS, GRIDDLE_SIZE, GRIDDLE_TOP, pattyIndex, slotFor } from './place'
import { COOK_TOTAL, FLIP, FLIP_START, pattyAt, spatulaAt } from './timeline'

export type GriddlePatty = { layer: Layer; start: number }

function Plate() {
  const detail = useDetail()
  const { width, depth, height } = GRIDDLE_SIZE
  return (
    <group>
      <mesh position-y={height / 2} receiveShadow={detail.shadows} castShadow={detail.shadows}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={griddleTexture()} metalness={0.55} roughness={0.42} color="#bdb6b0" />
      </mesh>
      {/* calor no centro, uma luz própria bem fraca */}
      <mesh position-y={height + 0.003} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[width * 0.8, depth * 0.8]} />
        <meshBasicMaterial map={griddleGlowTexture()} transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* proteção de trás e dos lados */}
      <mesh position={[0, height + 0.22, -depth / 2 + 0.04]} castShadow={detail.shadows}>
        <boxGeometry args={[width, 0.44, 0.08]} />
        <meshStandardMaterial color="#3a3532" metalness={0.6} roughness={0.38} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * width) / 2 - side * 0.04, height + 0.11, -0.2]} castShadow={detail.shadows}>
          <boxGeometry args={[0.08, 0.22, depth - 0.4]} />
          <meshStandardMaterial color="#3a3532" metalness={0.6} roughness={0.38} />
        </mesh>
      ))}
    </group>
  )
}

function CookingPatty({ patty, total }: { patty: GriddlePatty; total: number }) {
  const group = useRef<Group>(null)
  const activity = useActivity()
  const control = useMemo<PattyControl>(() => ({ cookTop: 0, cookBottom: 0, cookSide: 0, marksTop: 0, marksBottom: 0 }), [])
  const [x, z] = slotFor(pattyIndex(patty.layer.id), total)

  useFrame(() => {
    const node = group.current
    if (!node) return
    const t = now() - patty.start
    if (t < COOK_TOTAL + 2.4) activity.wake(0.3)
    if (t < 0) {
      node.visible = false
      return
    }
    const m = pattyAt(t)
    node.visible = true
    node.position.set(x, GRIDDLE_TOP + PATTY_H / 2 + m.y, z)
    node.rotation.z = m.turn * Math.PI
    // depois da virada a face de baixo (já marcada) fica para cima
    control.cookBottom = m.cookBottom
    control.marksBottom = m.marksBottom
    control.cookTop = m.cookTop
    control.marksTop = m.marksTop
    control.cookSide = m.cookSide
  })

  return (
    <group ref={group} visible={false}>
      <group position-y={-PATTY_H / 2}>
        <Patty variant={patty.layer.variant} control={control} />
      </group>
    </group>
  )
}

// Espátula de aço com cabo de madeira. A ponta da lâmina fica na origem.
function Spatula({ patties, total }: { patties: GriddlePatty[]; total: number }) {
  const group = useRef<Group>(null)
  const detail = useDetail()
  const rest = { x: 2.15, z: 1.55, yaw: -0.55 }

  useFrame(() => {
    const node = group.current
    if (!node) return
    const t = now()
    const busy = patties.find((p) => t - p.start >= FLIP_START && t - p.start <= FLIP_START + FLIP)
    let x = rest.x
    let z = rest.z
    let yaw = rest.yaw
    let tilt = 0
    let lift = 0
    if (busy) {
      const s = spatulaAt(t - busy.start)
      const [px, pz] = slotFor(pattyIndex(busy.layer.id), total)
      // a ponta entra pela direita até passar por baixo do centro da carne
      x = rest.x + (px + 0.15 - rest.x) * s.reach
      z = rest.z + (pz - rest.z) * s.reach
      yaw = rest.yaw * (1 - s.reach)
      tilt = s.tilt * 1.05
      lift = s.lift * 0.3
    }
    node.position.set(x, GRIDDLE_TOP + 0.015 + lift, z)
    node.rotation.set(0, yaw, tilt)
  })

  return (
    <group ref={group}>
      <mesh position={[0.55, 0, 0]} castShadow={detail.shadows}>
        <boxGeometry args={[1.1, 0.022, 0.86]} />
        <meshStandardMaterial color="#d9dcdf" metalness={0.9} roughness={0.28} />
      </mesh>
      <mesh position={[1.27, 0.12, 0]} rotation-z={0.42}>
        <boxGeometry args={[0.42, 0.03, 0.16]} />
        <meshStandardMaterial color="#c9cdd1" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[1.95, 0.3, 0]} rotation-z={Math.PI / 2 + 0.18} castShadow={detail.shadows}>
        <cylinderGeometry args={[0.075, 0.085, 1.15, 14]} />
        <meshStandardMaterial color="#7a4a2a" roughness={0.6} />
      </mesh>
    </group>
  )
}

// Fumaça subindo das carnes. Cada floco segue uma conta do tempo (nasce, sobe, some).
function Smoke({ patties, total }: { patties: GriddlePatty[]; total: number }) {
  const detail = useDetail()
  const count = detail.particles
  const points = useRef<Points>(null)
  const seeds = useMemo(() => {
    const rand = seededRandom(99)
    return Array.from({ length: count }, () => ({ period: 1.5 + rand() * 1.3, phase: rand() * 3, dx: rand() - 0.5, dz: rand() - 0.5, sway: rand() * 6 }))
  }, [count])
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('color', new BufferAttribute(new Float32Array(count * 4).fill(1), 4))
    return g
  }, [count])

  useFrame(() => {
    if (!points.current || !count) return
    const t = now()
    const position = geometry.getAttribute('position') as BufferAttribute
    const color = geometry.getAttribute('color') as BufferAttribute
    const active = patties.map((p) => ({ p, sizzle: pattyAt(t - p.start).sizzle * (t >= p.start ? 1 : 0) }))
    seeds.forEach((seed, i) => {
      const source = active[i % Math.max(1, active.length)]
      if (!source || source.sizzle <= 0) {
        color.setW(i, 0)
        return
      }
      const [sx, sz] = slotFor(pattyIndex(source.p.layer.id), total)
      const age = ((t + seed.phase) % seed.period) / seed.period
      position.setXYZ(
        i,
        sx + seed.dx * 1.7 + Math.sin(age * 3 + seed.sway) * 0.18,
        GRIDDLE_TOP + 0.3 + age * 1.9,
        sz + seed.dz * 1.5,
      )
      color.setW(i, Math.sin(age * Math.PI) * 0.42 * source.sizzle)
    })
    position.needsUpdate = true
    color.needsUpdate = true
  })

  if (!count) return null
  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial map={smokeTexture()} size={1.9} sizeAttenuation transparent depthWrite={false} vertexColors color="#f3ece4" />
    </points>
  )
}

const CHEESE_DROP = 0.35

// Queijo na chapa: espera a carne virar, cai por cima dela e derrete.
function GriddleCheese({ layer, patty, order, total, seenAt }: { layer: Layer; patty: GriddlePatty; order: number; total: number; seenAt: number }) {
  const group = useRef<Group>(null)
  const activity = useActivity()
  const dropAt = Math.max(seenAt, patty.start + FLIP_START + FLIP + 0.1)
  const [x, z] = slotFor(pattyIndex(patty.layer.id), total)
  const rest = GRIDDLE_TOP + PATTY_H + order * LAYER_HEIGHT.cheese

  useFrame(() => {
    const node = group.current
    if (!node) return
    const t = now() - dropAt
    if (t < 0) {
      node.visible = false
      activity.wake(0.3)
      return
    }
    node.visible = true
    const fall = Math.min(1, t / CHEESE_DROP)
    node.position.set(x, rest + 0.9 * (1 - fall * fall), z)
    if (t < CHEESE_DROP) activity.wake(0.3)
  })

  return (
    <group ref={group} visible={false}>
      <Cheese variant={layer.variant} order={order} meltFrom={dropAt + CHEESE_DROP} />
    </group>
  )
}

type Props = { patties: GriddlePatty[]; cheeses: Layer[]; total: number }

export default function Griddle({ patties, cheeses, total }: Props) {
  // quando cada fatia apareceu: as novas caem agora, as antigas continuam onde estavam
  const seen = useRef(new Map<string, number>())
  const t = now()
  for (const cheese of cheeses) if (!seen.current.has(cheese.id)) seen.current.set(cheese.id, t)
  for (const id of [...seen.current.keys()]) if (!cheeses.some((cheese) => cheese.id === id)) seen.current.delete(id)

  return (
    <group position={GRIDDLE_POS}>
      <Plate />
      {patties.map((patty) => (
        <CookingPatty key={patty.layer.id} patty={patty} total={total} />
      ))}
      {patties.flatMap((patty) =>
        cheeses
          .filter((cheese) => cheese.patty === pattyIndex(patty.layer.id))
          .map((cheese, order) => (
            <GriddleCheese key={cheese.id} layer={cheese} patty={patty} order={order} total={total} seenAt={seen.current.get(cheese.id) ?? t} />
          )),
      )}
      <Spatula patties={patties} total={total} />
      <Smoke patties={patties} total={total} />
    </group>
  )
}
