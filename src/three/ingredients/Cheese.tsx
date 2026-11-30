import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry,
  LatheGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector2,
  type Group,
  type Material,
} from 'three'
import type { CheeseId } from '../../data/ingredients'
import { hashString, seededRandom } from '../../lib/random'
import { useActivity } from '../activity'
import { makeNoise2D } from '../geometry'
import { useDetail, type Detail } from '../quality'
import { makeTexture } from '../textures'
import { clamp, easeOutCubic, now } from '../time'

export const MELT_TIME = 1.7
const SIDE = 1.95 // lado da fatia
const THICK = 0.036
const RADIUS = 1.02 // borda da carne embaixo do queijo

type Look = { color: string; roughness: number; spots: boolean }

const looks: Record<CheeseId, Look> = {
  cheddar: { color: '#ec7806', roughness: 0.32, spots: false },
  prato: { color: '#f2b61c', roughness: 0.34, spots: false },
  mucarela: { color: '#ecdfbc', roughness: 0.4, spots: false },
  provolone: { color: '#e9bf62', roughness: 0.38, spots: true },
}

// Textura leve: variação de tom e, no provolone, manchinhas gratinadas.
function cheeseTexture(id: CheeseId) {
  const look = looks[id]
  return makeTexture(`queijo-${id}`, 256, 256, (ctx, w, h) => {
    const rand = seededRandom(hashString(id))
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 160; i++) {
      const x = rand() * w
      const y = rand() * h
      const r = 6 + rand() * 18
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, rand() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(200,170,120,0.18)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    if (look.spots) {
      for (let i = 0; i < 26; i++) {
        const x = rand() * w
        const y = rand() * h
        const r = 4 + rand() * 12
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, 'rgba(170, 100, 40, 0.75)')
        g.addColorStop(1, 'rgba(170, 100, 40, 0)')
        ctx.fillStyle = g
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
    }
  })
}

const materials = new Map<string, Material>()
function cheeseMaterial(id: CheeseId, detail: Detail) {
  const key = `${id}-${detail.physical}`
  let material = materials.get(key)
  if (!material) {
    const look = looks[id]
    const common = {
      color: look.color,
      map: cheeseTexture(id),
      roughness: look.roughness,
      // um pouco de luz própria imita a luz que atravessa o queijo derretido
      emissive: look.color,
      emissiveIntensity: 0.05,
    }
    material = detail.physical
      ? new MeshPhysicalMaterial({ ...common, clearcoat: 0.4, clearcoatRoughness: 0.35 })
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

type Props = {
  variant: string
  order?: number // segunda fatia na mesma carne fica girada, para as pontas não coincidirem
  meltFrom: number | null // quando começa a derreter; null = já derretido
}

// Fatia quadrada que amolece: as pontas caem pela borda da carne e soltam pingos.
export function Cheese({ variant, order = 0, meltFrom }: Props) {
  const id = (variant in looks ? variant : 'cheddar') as CheeseId
  const detail = useDetail()
  const activity = useActivity()
  const segments = detail.physical ? 30 : 18
  const geometry = useMemo(() => new BoxGeometry(SIDE, THICK, SIDE, segments, 1, segments), [segments])
  const base = useMemo(() => Float32Array.from(geometry.getAttribute('position').array), [geometry])
  const noise = useMemo(() => makeNoise2D(hashString(`${variant}-${order}`)), [variant, order])
  const drips = useRef<Group>(null)
  const last = useRef(-1)
  const angle = Math.PI / 4 + order * 0.45 + (hashString(variant) % 100) / 400

  // pingos nas quatro pontas, cada um com seu comprimento
  const dripSpecs = useMemo(() => {
    const rand = seededRandom(hashString(`${variant}-gotas-${order}`))
    return [0, 1, 2, 3].map((k) => {
      const a = (k * Math.PI) / 2 + Math.PI / 4
      const corner = Math.hypot(SIDE / 2, SIDE / 2)
      return { x: Math.cos(a) * corner, z: Math.sin(a) * corner, length: 0.1 + rand() * 0.16, width: 0.03 + rand() * 0.018 }
    })
  }, [variant, order])

  useEffect(() => () => geometry.dispose(), [geometry])

  // Deforma a fatia conforme derrete (m de 0 a 1).
  function shape(m: number) {
    const position = geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      const x0 = base[i * 3]
      const y0 = base[i * 3 + 1]
      const z0 = base[i * 3 + 2]
      const r = Math.hypot(x0, z0)
      const over = Math.max(0, r - RADIUS)
      // passa da borda: dobra para baixo e encosta na lateral da carne
      const pull = r > 1e-5 ? (r - over * 0.55 * m) / r : 1
      const droop = Math.max(-0.32, -m * over ** 1.35 * 1.6)
      const sag = -m * 0.01 * (1 - Math.min(1, r))
      const ripple = (noise(x0 * 3.2 + 7, z0 * 3.2 + 7) - 0.5) * 0.022 * m
      position.setXYZ(i, x0 * pull, y0 + THICK / 2 + droop + sag + ripple, z0 * pull)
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
      const grow = clamp((m - 0.45) / 0.55)
      group.children.forEach((drip, k) => {
        const spec = dripSpecs[k]
        const over = Math.hypot(SIDE / 2, SIDE / 2) - RADIUS
        const pull = 1 - (over * 0.55 * m) / Math.hypot(SIDE / 2, SIDE / 2)
        drip.position.set(spec.x * pull, THICK / 2 + Math.max(-0.32, -m * over ** 1.35 * 1.6) + 0.01, spec.z * pull)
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
