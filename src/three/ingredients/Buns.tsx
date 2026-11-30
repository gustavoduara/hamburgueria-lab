import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  PlaneGeometry,
  type Group,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Material,
} from 'three'
import type { BunId } from '../../data/ingredients'
import { LAYER_HEIGHT } from '../../burger/layers'
import { hashString, seededRandom } from '../../lib/random'
import { makeWobble, revolve, surfaceNormal, surfacePoint, type Displace, type Profile } from '../geometry'
import { useDetail, type Detail } from '../quality'
import { clamp, easeOutBack, now } from '../time'
import { useActivity } from '../activity'
import { makeTexture } from '../textures'
import { drawMark } from '../../brand/drawLogo'
import { crumbTexture, crustBumpTexture } from './bunTextures'

type Look = {
  top: string // topo da cúpula, mais assado
  mid: string
  band: string // faixa clara perto da base
  crumb: string
  roughness: number
  clearcoat: number
  topping: 'gergelim' | 'fuba' | null
  seed: string
}

// Cada pão tem a sua cor de forno, brilho e cobertura.
const looks: Record<BunId, Look> = {
  brioche: { top: '#9c4e17', mid: '#c9772a', band: '#efc07a', crumb: '#f6dfae', roughness: 0.36, clearcoat: 0.75, topping: 'gergelim', seed: '#f6ead0' },
  australiano: { top: '#3a1d10', mid: '#51301c', band: '#7b4a2c', crumb: '#c99a6e', roughness: 0.52, clearcoat: 0.22, topping: 'fuba', seed: '#e7c98d' },
  carvao: { top: '#141110', mid: '#211d1b', band: '#3a3431', crumb: '#5a514b', roughness: 0.4, clearcoat: 0.5, topping: 'gergelim', seed: '#f3ead6' },
  batata: { top: '#c98a1f', mid: '#e3a83b', band: '#f7d784', crumb: '#fbe7b4', roughness: 0.55, clearcoat: 0.12, topping: null, seed: '#ffffff' },
}

const TOP_H = LAYER_HEIGHT['bun-top']
const BOTTOM_H = LAYER_HEIGHT['bun-bottom']

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Pão de cima: base reta (o corte), borda arredondada e cúpula de travesseiro.
const topProfile: Profile = (t) => {
  if (t < 0.16) {
    const k = t / 0.16
    return [k * 0.93, 0.012 * k]
  }
  if (t < 0.3) {
    const a = ((t - 0.16) / 0.14) * (Math.PI / 2)
    return [0.93 + 0.075 * Math.sin(a), 0.012 + 0.13 * (1 - Math.cos(a))]
  }
  const theta = ((t - 0.3) / 0.7) * (Math.PI / 2)
  return [1.005 * Math.cos(theta) ** 0.8, 0.142 + (TOP_H - 0.142) * Math.sin(theta) ** 0.93]
}

// Pão de baixo: fundo reto, lateral levemente estufada e o corte em cima (sem tampa:
// o miolo é uma peça à parte, com textura própria).
const bottomProfile: Profile = (t) => {
  if (t < 0.15) return [(t / 0.15) * 0.9, 0]
  if (t < 0.32) {
    const a = ((t - 0.15) / 0.17) * (Math.PI / 2)
    return [0.9 + 0.1 * Math.sin(a), 0.1 * (1 - Math.cos(a))]
  }
  if (t < 0.8) {
    const k = (t - 0.32) / 0.48
    return [1 + 0.014 * Math.sin(k * Math.PI), 0.1 + k * (BOTTOM_H - 0.06 - 0.1)]
  }
  const a = ((t - 0.8) / 0.2) * (Math.PI / 2)
  return [0.945 + 0.055 * Math.cos(a), BOTTOM_H - 0.06 + 0.06 * Math.sin(a)]
}

// Percorrido da borda para o centro, para a face ficar virada para cima.
const crumbProfile: Profile = (t) => [(1 - t) * 0.945, BOTTOM_H - 0.002 + 0.008 * (1 - (1 - t) ** 2)]

function displaceFor(id: string, lumpy: boolean): Displace {
  const seed = hashString(id)
  const round = makeWobble(seed, [
    [2, 0.016],
    [3, 0.011],
    [5, 0.005],
  ])
  const lump = makeWobble(seed + 1, [
    [2, 0.05],
    [3, 0.025],
  ])
  return (p, phi) => {
    const k = 1 + round(phi)
    p.x *= k
    p.z *= k
    if (lumpy && p.y > 0.15) p.y += lump(phi) * (p.y - 0.15) * 0.22
  }
}

// Cor de forno pintada direto nos vértices: faixa clara embaixo, topo mais dourado.
function paint(geometry: BufferGeometry, look: Look, part: 'top' | 'bottom') {
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const colors = new Float32Array(position.count * 3)
  const top = new Color(look.top)
  const mid = new Color(look.mid)
  const band = new Color(look.band)
  const crumb = new Color(look.crumb)
  const c = new Color()
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const t = uv.getY(i)
    if (part === 'top') {
      if (t < 0.15) c.copy(crumb)
      else {
        const h = clamp((y - 0.14) / (TOP_H - 0.14))
        c.copy(band).lerp(mid, smoothstep(0, 0.3, h)).lerp(top, smoothstep(0.4, 1, h))
      }
    } else {
      c.copy(mid).lerp(band, smoothstep(0.5, 0.97, y / BOTTOM_H))
      if (t < 0.15) c.multiplyScalar(0.9)
    }
    const jitter = 1 + (Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453) - 0.5) * 0.06
    colors[i * 3] = c.r * jitter
    colors[i * 3 + 1] = c.g * jitter
    colors[i * 3 + 2] = c.b * jitter
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
}

const cache = new Map<string, unknown>()
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

function crustMaterial(id: BunId, detail: Detail): Material {
  const look = looks[id]
  return cached(`casca-${id}-${detail.physical}`, () =>
    detail.physical
      ? new MeshPhysicalMaterial({
          vertexColors: true,
          roughness: look.roughness,
          clearcoat: look.clearcoat,
          clearcoatRoughness: 0.32,
          bumpMap: crustBumpTexture(),
          bumpScale: 1.4,
        })
      : new MeshStandardMaterial({ vertexColors: true, roughness: look.roughness + 0.05, bumpMap: crustBumpTexture(), bumpScale: 1.4 }),
  )
}

const up = new Vector3(0, 1, 0)

// Sementes (ou fubá) espalhadas sobre a cúpula, cada uma deitada na superfície.
function toppingMesh(id: BunId, detail: Detail, profile: Profile, displace: Displace) {
  const look = looks[id]
  if (!look.topping) return null
  const fuba = look.topping === 'fuba'
  const count = fuba ? Math.round(detail.seeds * 1.8) : detail.seeds
  return cached(`cobertura-${id}-${count}`, () => {
    const geometry = new SphereGeometry(1, fuba ? 5 : 8, fuba ? 4 : 6)
    const material = new MeshStandardMaterial({ color: look.seed, roughness: fuba ? 0.9 : 0.5 })
    const mesh = new InstancedMesh(geometry, material, count)
    const rand = seededRandom(hashString(id) + 77)
    const matrix = new Matrix4()
    const quaternion = new Quaternion()
    const twist = new Quaternion()
    const scale = new Vector3()
    const position = new Vector3()
    const normal = new Vector3()
    for (let k = 0; k < count; k++) {
      let t = 0
      // mais sementes onde a cúpula é mais larga, para ficarem espalhadas por igual
      do t = (fuba ? 0.42 : 0.5) + rand() * 0.49
      while (rand() > profile(t)[0] + 0.12)
      const phi = rand() * Math.PI * 2
      surfacePoint(profile, displace, t, phi, position)
      surfaceNormal(profile, displace, t, phi, normal)
      quaternion.setFromUnitVectors(up, normal)
      twist.setFromAxisAngle(up, rand() * Math.PI * 2)
      quaternion.multiply(twist)
      if (fuba) scale.set(0.02 + rand() * 0.012, 0.006, 0.016 + rand() * 0.01)
      else scale.set(0.045 * (0.85 + rand() * 0.3), 0.016, 0.026)
      position.addScaledVector(normal, fuba ? 0.003 : 0.008)
      matrix.compose(position, quaternion, scale)
      mesh.setMatrixAt(k, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.receiveShadow = true
    return mesh
  })
}

// Bandeirinha da casa espetada no pão, com a logo. Aparece com um pulinho.
const flagTexture = () =>
  makeTexture('bandeira', 256, 176, (ctx, w, h) => {
    ctx.fillStyle = '#c4321a'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffbe2e'
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, w - 12, h - 12)
    drawMark(ctx, w / 2 - 62, h / 2 - 62, 124)
  })
const stickGeometry = new CylinderGeometry(0.016, 0.016, 1, 8)
const flagGeometry = new PlaneGeometry(0.42, 0.29)
const stickMaterial = new MeshStandardMaterial({ color: '#d8b07a', roughness: 0.7 })
let flagMaterial: MeshStandardMaterial | null = null

function Flag() {
  const group = useRef<Group>(null)
  const activity = useActivity()
  const born = useMemo(() => now(), [])
  flagMaterial ??= new MeshStandardMaterial({ map: flagTexture(), side: DoubleSide, roughness: 0.6 })
  useFrame(() => {
    const k = clamp((now() - born) / 0.5)
    if (k < 1) activity.wake(0.2)
    group.current?.scale.setScalar(Math.max(0.0001, easeOutBack(k, 2.2)))
  })
  return (
    <group ref={group} position={[0.22, TOP_H - 0.12, 0.08]} rotation={[0, 0.5, 0.06]}>
      <mesh geometry={stickGeometry} material={stickMaterial} position-y={0.36} dispose={null} />
      <mesh geometry={flagGeometry} material={flagMaterial} position={[0.22, 0.72, 0]} dispose={null} />
    </group>
  )
}

export function BunTop({ variant }: { variant: string }) {
  const id = (variant.split(':')[0] as BunId) in looks ? (variant.split(':')[0] as BunId) : 'brioche'
  const detail = useDetail()
  const displace = useMemo(() => displaceFor(`topo-${id}`, true), [id])
  const geometry = useMemo(
    () =>
      cached(`pao-topo-${id}-${detail.segments}`, () => {
        const g = revolve(topProfile, Math.round(detail.segments * 0.6), detail.segments, displace)
        paint(g, looks[id], 'top')
        return g
      }),
    [id, detail.segments, displace],
  )
  const topping = useMemo(() => toppingMesh(id, detail, topProfile, displace), [id, detail, displace])

  return (
    <group>
      <mesh geometry={geometry} material={crustMaterial(id, detail)} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      {topping && <primitive object={topping} dispose={null} />}
      {variant.includes('bandeira') && <Flag />}
    </group>
  )
}

export function BunBottom({ variant }: { variant: string }) {
  const [raw, toast] = variant.split(':')
  const id = (raw as BunId) in looks ? (raw as BunId) : 'brioche'
  const detail = useDetail()
  const displace = useMemo(() => displaceFor(`base-${id}`, false), [id])
  const crust = useMemo(
    () =>
      cached(`pao-base-${id}-${detail.segments}`, () => {
        const g = revolve(bottomProfile, Math.round(detail.segments * 0.45), detail.segments, displace)
        paint(g, looks[id], 'bottom')
        return g
      }),
    [id, detail.segments, displace],
  )
  const crumb = useMemo(
    () => cached(`miolo-${id}-${detail.segments}`, () => revolve(crumbProfile, 6, detail.segments, displace, 'planar', 0.95)),
    [id, detail.segments, displace],
  )
  const crumbMaterial = cached(
    `miolo-material-${id}-${toast === 'tostado'}`,
    () => new MeshStandardMaterial({ map: crumbTexture(looks[id].crumb, toast === 'tostado'), roughness: 0.88 }),
  )

  return (
    <group>
      <mesh geometry={crust} material={crustMaterial(id, detail)} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={crumb} material={crumbMaterial} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}
