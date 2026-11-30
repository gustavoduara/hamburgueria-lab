import { useEffect, useMemo } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { hashString, seededRandom } from '../../lib/random'
import { discParts, makeNoise2D, makeWobble, revolve, type Displace } from '../geometry'
import { useDetail, type Detail } from '../quality'
import { clamp } from '../time'
import { baconTexture, breadingTexture, jalapenoTexture } from './extraTextures'

const cache = new Map<string, unknown>()
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

// ----- bacon ondulado -----

// Fatia comprida que ondula para cima e para baixo e entorta um pouco para os lados.
function baconStrip(seed: number, segments: number) {
  const rand = seededRandom(seed)
  const geometry = new BoxGeometry(2.15, 0.026, 0.34, segments, 1, 4)
  const position = geometry.getAttribute('position')
  const phase = rand() * 6
  const phase2 = rand() * 6
  const phase3 = rand() * 6
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const wave = 0.045 * Math.sin(x * 6.2 + phase) + 0.012 * Math.sin(x * 15 + phase2)
    const twist = 0.18 * Math.sin(x * 2.1 + phase3)
    const taper = 1 - 0.18 * (Math.abs(x) / 1.075) ** 4
    position.setXYZ(i, x, y + wave + z * twist, z * taper + 0.035 * Math.sin(x * 2.6 + phase3))
  }
  geometry.computeVertexNormals()
  return geometry
}

function baconMaterial(detail: Detail) {
  return cached(`bacon-material-${detail.physical}`, () =>
    detail.physical
      ? new MeshPhysicalMaterial({ map: baconTexture(), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 })
      : new MeshStandardMaterial({ map: baconTexture(), roughness: 0.45 }),
  )
}

export function Bacon({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const strips = useMemo(() => [baconStrip(seed, 48), baconStrip(seed + 7, 48)], [seed])
  useEffect(() => () => strips.forEach((strip) => strip.dispose()), [strips])
  const turn = ((seed % 100) / 100) * Math.PI
  return (
    <group rotation-y={turn}>
      <mesh geometry={strips[0]} material={baconMaterial(detail)} position-y={0.045} rotation-y={0.55} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={strips[1]} material={baconMaterial(detail)} position-y={0.07} rotation-y={-0.6} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}

// ----- ovo frito -----

function eggWhite(seed: number, segments: number) {
  const outline = makeWobble(seed, [
    [3, 0.06],
    [5, 0.05],
    [9, 0.03],
    [17, 0.02],
    [29, 0.012],
  ])
  // da borda para o centro: a clara afina na beirada rendada
  const displace: Displace = (p, phi, t) => {
    const k = 1 + outline(phi)
    p.x = p.x * k + 0.08
    p.z = p.z * k - 0.05
    p.y = 0.012 + 0.05 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5)
  }
  const geometry = revolve((t) => [(1 - t) * 0.98, 0], 12, segments, displace)
  const position = geometry.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  const white = new Color('#fbf7ec')
  const crisp = new Color('#c9883a')
  const noise = makeNoise2D(seed)
  const c = new Color()
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < position.count; i++) {
    const edge = 1 - uv.getY(i)
    const brown = clamp((edge - 0.78) / 0.22) * (0.5 + noise(position.getX(i) * 6, position.getZ(i) * 6) * 0.8)
    c.copy(white).lerp(crisp, clamp(brown))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function eggMaterials(detail: Detail) {
  return cached(`ovo-materiais-${detail.physical}`, () => ({
    white: new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: DoubleSide }),
    yolk: detail.physical
      ? new MeshPhysicalMaterial({ color: '#ffae12', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08 })
      : new MeshStandardMaterial({ color: '#ffae12', roughness: 0.16 }),
  }))
}

const yolkGeometry = new SphereGeometry(0.3, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2)

export function Egg({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const white = useMemo(() => cached(`clara-${seed}-${detail.segments}`, () => eggWhite(seed, detail.segments)), [seed, detail.segments])
  const { white: whiteMaterial, yolk } = eggMaterials(detail)
  return (
    <group>
      <mesh geometry={white} material={whiteMaterial} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={yolkGeometry} material={yolk} position={[0.14, 0.055, -0.1]} scale={[1, 0.62, 1]} castShadow={detail.shadows} dispose={null} />
    </group>
  )
}

// ----- onion rings empanadas -----

function breadedRing(seed: number) {
  const geometry: BufferGeometry = new TorusGeometry(0.33, 0.1, 12, 40)
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const noise = makeNoise2D(seed)
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const bump = (noise(p.x * 9 + p.z * 3, p.y * 9) - 0.5) * 0.05
    position.setXYZ(i, p.x + normal.getX(i) * bump, p.y + normal.getY(i) * bump, p.z + normal.getZ(i) * bump)
  }
  geometry.computeVertexNormals()
  return geometry
}

const ringMaterial = () => cached('onion-material', () => new MeshStandardMaterial({ map: breadingTexture(), roughness: 0.62 }))

export function OnionRings({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const rings = useMemo(() => {
    const rand = seededRandom(seed)
    const spots: [number, number, number][] = [
      [-0.4, 0.075, 0.24],
      [0.42, 0.075, 0.2],
      [0.02, 0.1, -0.4],
    ]
    return spots.map((spot, k) => ({
      geometry: cached(`anel-empanado-${k}`, () => breadedRing(k + 3)),
      position: spot,
      rotation: [Math.PI / 2 + (rand() - 0.5) * 0.25, (rand() - 0.5) * 0.25, rand() * Math.PI] as [number, number, number],
    }))
  }, [seed])
  return (
    <group>
      {rings.map((ring, k) => (
        <mesh key={k} geometry={ring.geometry} material={ringMaterial()} position={ring.position} rotation={ring.rotation} scale={[1, 1, 0.78]} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      ))}
    </group>
  )
}

// ----- jalapeño -----

export function Jalapeno({ id }: { id: string }) {
  const detail = useDetail()
  const parts = useMemo(() => cached(`jalapeno-${detail.segments}`, () => discParts(0.17, 0.03, Math.round(detail.segments * 0.6))), [detail.segments])
  const materials = cached('jalapeno-materiais', () => ({
    face: new MeshStandardMaterial({ map: jalapenoTexture(), roughness: 0.35 }),
    skin: new MeshStandardMaterial({ color: '#2a5c17', roughness: 0.3 }),
  }))
  const slices = useMemo(() => {
    const rand = seededRandom(hashString(id))
    return Array.from({ length: 7 }, (_, k) => {
      const angle = (k / 7) * Math.PI * 2 + rand() * 0.6
      const spread = k === 6 ? 0.08 : 0.38 + rand() * 0.28
      return {
        position: [Math.cos(angle) * spread, 0.006 + (k % 2) * 0.012, Math.sin(angle) * spread] as [number, number, number],
        rotation: [(rand() - 0.5) * 0.15, rand() * Math.PI * 2, (rand() - 0.5) * 0.15] as [number, number, number],
      }
    })
  }, [id])
  return (
    <group>
      {slices.map((slice, k) => (
        <group key={k} position={slice.position} rotation={slice.rotation}>
          <mesh geometry={parts.side} material={materials.skin} dispose={null} />
          <mesh geometry={parts.top} material={materials.face} castShadow={detail.shadows} dispose={null} />
          <mesh geometry={parts.bottom} material={materials.face} dispose={null} />
        </group>
      ))}
    </group>
  )
}
