import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, LatheGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, type Group, type Material } from 'three'
import type { CheeseId, MeatId } from '../../data/ingredients'
import { LAYER_HEIGHT } from '../../burger/layers'
import { hashString, seededRandom } from '../../lib/random'
import { useActivity } from '../activity'
import { smoothstep } from '../procedural'
import { useDetail, type Detail } from '../quality'
import { bakeSurface } from '../surfaces/bake'
import { clamp, easeOutCubic, now } from '../time'
import { PATTY_H, pattySurface } from './Patty'

export const MELT_TIME = 1.7
const SIDE = 1.95 // lado da fatia
const THICK = 0.034
const GAP = 0.003 // folga para a carne não atravessar o queijo
const FINE = 0.008 // farelo miúdo da carne, que a fatia cobre sem acompanhar
const FLAT_LIFT = 0.05 // fatia ainda dura: apoiada só nos calombos mais altos
const STACKED = THICK + GAP - LAYER_HEIGHT.cheese // a segunda fatia deita sobre a primeira

type Look = { color: string; clearcoat: number }

const looks: Record<CheeseId, Look> = {
  cheddar: { color: '#f2921c', clearcoat: 0.55 },
  prato: { color: '#f5bf34', clearcoat: 0.5 },
  mucarela: { color: '#f2e7cb', clearcoat: 0.45 },
  provolone: { color: '#eec877', clearcoat: 0.4 },
}

const materials = new Map<string, Material>()
function cheeseMaterial(id: CheeseId, detail: Detail) {
  const size = detail.mode === 'leve' ? 256 : 512
  const key = `${id}-${detail.physical}-${size}`
  let material = materials.get(key)
  if (!material) {
    const look = looks[id]
    const surface = bakeSurface('queijo', [id], size)
    const common = {
      color: look.color,
      map: surface.map,
      bumpMap: surface.bump,
      bumpScale: 1.5,
      roughnessMap: surface.rough,
      roughness: 1,
      // um pouco de luz própria imita a luz que atravessa o queijo derretido
      emissive: look.color,
      emissiveIntensity: 0.05,
    }
    material = detail.physical
      ? new MeshPhysicalMaterial({ ...common, clearcoat: look.clearcoat, clearcoatRoughness: 0.14 })
      : new MeshStandardMaterial(common)
    materials.set(key, material)
  }
  return material
}

// Gota de queijo: um fio que afina e termina numa bolinha.
const dripGeometry = new LatheGeometry(
  [
    new Vector2(0.0001, -1),
    new Vector2(0.75, -0.93),
    new Vector2(0.95, -0.8),
    new Vector2(0.62, -0.55),
    new Vector2(0.55, -0.2),
    new Vector2(0.75, 0),
  ],
  10,
)

// O que está embaixo da fatia: a carne (com o relevo de verdade) ou, sem carne, o miolo do pão.
type Under = {
  rim: (psi: number) => number // quanto a borda avança em cada ângulo
  lump: (x: number, z: number) => number
  crumble: (x: number, y: number, z: number) => number
  edge: number // onde a face de cima começa a curvar
  bend: number // raio da curva da borda
  drop: number // até onde a aba desce pela lateral
  dome: (r: number) => number // altura da face de cima, a partir da base da fatia
  height: number // altura da peça de baixo (o relevo é calculado no espaço dela)
}

const BUN_UNDER: Under = {
  rim: () => 1,
  lump: () => 0,
  crumble: () => 0,
  edge: 0.9,
  bend: 0.1,
  drop: 0.3,
  dome: (r) => 0.004 * (1 - Math.min(1, r / 0.95) ** 2),
  height: 0,
}

function underFor(meat: string | undefined): Under {
  if (!meat) return BUN_UNDER
  return {
    ...pattySurface(meat as MeatId),
    edge: 0.93,
    bend: 0.11,
    drop: 0.24,
    dome: (r) => -0.005 + 0.012 * (1 - Math.min(1, r / 0.95) ** 2),
    height: PATTY_H,
  }
}

// Quanto cada direção encolhe quando a fatia quadrada derrete e arredonda as pontas.
function roundFactor(x: number, z: number) {
  const r = Math.hypot(x, z)
  if (r < 1e-6) return 1
  const c = Math.abs(x) / r
  const s = Math.abs(z) / r
  return (c ** 4 + s ** 4) ** -0.25 * Math.max(c, s)
}

type Props = {
  variant: string
  order?: number // segunda fatia na mesma carne fica girada, para as pontas não coincidirem
  meltFrom: number | null // quando começa a derreter; null = já derretido
  under?: string // a carne embaixo (sem carne, a fatia fica sobre o pão)
}

// Fatia que amolece: as pontas arredondam, dobram pela borda e grudam na lateral da carne,
// assentando nos calombos; no fim, pingos escorrem das abas.
export function Cheese({ variant, order = 0, meltFrom, under }: Props) {
  const id = (variant in looks ? variant : 'cheddar') as CheeseId
  const detail = useDetail()
  const activity = useActivity()
  const segments = detail.physical ? 44 : 22
  const geometry = useMemo(() => new BoxGeometry(SIDE, THICK, SIDE, segments, 1, segments), [segments])
  const base = useMemo(() => Float32Array.from(geometry.getAttribute('position').array), [geometry])
  const rounding = useMemo(() => {
    const factors = new Float32Array(base.length / 3)
    for (let i = 0; i < factors.length; i++) factors[i] = roundFactor(base[i * 3], base[i * 3 + 2])
    return factors
  }, [base])
  const surface = useMemo(() => underFor(under), [under])
  const drips = useRef<Group>(null)
  const last = useRef(-1)
  const angle = Math.PI / 4 + order * 0.45 + (hashString(variant) % 100) / 400

  // pingos: um na ponta de cada aba e alguns menores ao lado
  const dripSpecs = useMemo(() => {
    const rand = seededRandom(hashString(`${variant}-gotas-${order}`))
    return [0, 1, 2, 3].flatMap((k) => {
      const a = (k * Math.PI) / 2 + Math.PI / 4
      const side = a + (rand() > 0.5 ? 1 : -1) * (0.16 + rand() * 0.08)
      const edge = (t: number) => SIDE / 2 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)))
      return [
        { x: Math.cos(a) * edge(a), z: Math.sin(a) * edge(a), length: 0.08 + rand() * 0.14, width: 0.03 + rand() * 0.014 },
        { x: Math.cos(side) * edge(side), z: Math.sin(side) * edge(side), length: 0.04 + rand() * 0.08, width: 0.022 + rand() * 0.01 },
      ]
    })
  }, [variant, order])

  useEffect(() => () => geometry.dispose(), [geometry])

  // trocou a carne embaixo: o queijo se acomoda de novo no formato novo
  useEffect(() => {
    last.current = -1
    activity.wake(0.3)
  }, [surface, activity])

  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const point: [number, number, number] = [0, 0, 0]

  // Onde fica um ponto da fatia (x0, z0 no quadrado original) com o derretimento m.
  // "outer" diz se é a face de cima (1) ou a de baixo (0).
  function place(x0: number, z0: number, round: number, outer: boolean, m: number) {
    const k = 1 + (round - 1) * 0.55 * m
    const x = x0 * k
    const z = z0 * k
    const r = Math.hypot(x, z)
    const dx = r > 1e-6 ? x / r : 0
    const dz = r > 1e-6 ? z / r : 0
    // direção no espaço da carne (a fatia está girada sobre ela)
    const wx = dx * ca + dz * sa
    const wz = -dx * sa + dz * ca
    const rim = surface.rim(Math.atan2(wx, wz))
    const lift = order * STACKED
    const r0 = surface.edge * rim
    // dura no começo, a curva da dobra é larga; derretida, abraça a borda
    const rho = (surface.bend * rim + order * (THICK + GAP)) / Math.max(m, 0.04)
    const s = r - r0
    let rb = r
    let yb = lift + FLAT_LIFT + (surface.dome(r / rim) - FLAT_LIFT) * m
    let theta = 0
    let pile = 0
    if (s > 0) {
      const edgeY = lift + FLAT_LIFT + (surface.dome(surface.edge) - FLAT_LIFT) * m
      const arc = (rho * Math.PI) / 2
      if (s < arc) {
        theta = s / rho
        rb = r0 + rho * Math.sin(theta)
        yb = edgeY - rho * (1 - Math.cos(theta))
      } else {
        theta = Math.PI / 2
        rb = r0 + rho
        yb = edgeY - rho - (s - arc)
      }
      // comprida demais para a lateral: o excesso se acumula embaixo, mais grosso
      if (yb < -surface.drop) {
        pile = -surface.drop - yb
        yb = -surface.drop
        rb += pile * 0.45
      }
    }
    const sn = Math.sin(theta)
    const cs = Math.cos(theta)
    // derretida, a fatia assenta no relevo da carne (por cima e pela lateral)
    let bump = 0
    if (m > 0 && surface.height) {
      const px = wx * rb
      const pz = wz * rb
      const lump = surface.lump(px, pz)
      const py = surface.height + (s > 0 ? yb - lift : surface.dome(r / rim) + lump)
      const amount = surface.crumble(px, py, pz)
      const e = smoothstep(0.72, 0.98, rb)
      const len = Math.hypot(e, 1 - e) || 1
      bump = m * (lump * cs + amount * ((e / len) * sn + 0.7 * ((1 - e) / len) * cs))
    }
    // fica mais fina onde esticou na dobra e mais grossa onde acumulou
    const thick = THICK * (1 - 0.15 * m * Math.sin(2 * theta)) + pile * 0.5
    const off = GAP + FINE + bump + (outer ? thick : 0)
    point[0] = dx * (rb + sn * off)
    point[1] = yb + cs * off
    point[2] = dz * (rb + sn * off)
    return point
  }

  // Deforma a fatia conforme derrete (m de 0 a 1).
  function shape(m: number) {
    const position = geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      const p = place(base[i * 3], base[i * 3 + 2], rounding[i], base[i * 3 + 1] > 0, m)
      position.setXYZ(i, p[0], p[1], p[2])
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }

  useFrame(() => {
    const m = meltFrom === null ? 1 : easeOutCubic(clamp((now() - meltFrom) / MELT_TIME))
    if (meltFrom !== null && m < 1) activity.wake(0.3)
    if (Math.abs(m - last.current) < 0.003) return
    last.current = m
    shape(m)
    const group = drips.current
    if (group) {
      const grow = clamp((m - 0.5) / 0.5)
      group.children.forEach((drip, k) => {
        const spec = dripSpecs[k]
        const p = place(spec.x, spec.z, roundFactor(spec.x, spec.z), true, m)
        // nasce um pouco para dentro da aba, para não ficar solto
        drip.position.set(p[0], p[1] + 0.012, p[2])
        drip.scale.set(spec.width, Math.max(0.0001, spec.length * grow), spec.width)
        drip.visible = grow > 0.01
      })
    }
  })

  const material = cheeseMaterial(id, detail)
  return (
    <group rotation-y={angle}>
      <mesh geometry={geometry} material={material} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <group ref={drips}>
        {dripSpecs.map((spec) => (
          <mesh key={`${spec.x}-${spec.z}`} geometry={dripGeometry} material={material} visible={false} dispose={null} />
        ))}
      </group>
    </group>
  )
}
