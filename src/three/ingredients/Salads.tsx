import { useEffect, useMemo } from 'react'
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
  type Material,
} from 'three'
import { hashString, seededRandom } from '../../lib/random'
import { discParts, makeWobble, revolve, type Displace } from '../geometry'
import { useDetail, type Detail } from '../quality'
import { clamp } from '../time'
import { lettuceTexture, pickleTexture, tomatoTexture } from './saladTextures'

const cache = new Map<string, unknown>()
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Cores pintadas nos vértices conforme a distância do centro (0 no meio, 1 na borda).
function paintRadial(geometry: BufferGeometry, radius: number, stops: [number, string][]) {
  const position = geometry.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  const parsed = stops.map(([at, hex]) => [at, new Color(hex)] as const)
  const c = new Color()
  for (let i = 0; i < position.count; i++) {
    const r = clamp(Math.hypot(position.getX(i), position.getZ(i)) / radius)
    let k = 0
    while (k < parsed.length - 2 && r > parsed[k + 1][0]) k++
    const [a, ca] = parsed[k]
    const [b, cb] = parsed[k + 1]
    c.copy(ca).lerp(cb, clamp((r - a) / (b - a)))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
}

// ----- alface crespa -----

function leafGeometry(seed: number, radius: number, segments: number) {
  const outline = makeWobble(seed, [
    [5, 0.05],
    [9, 0.03],
    [17, 0.016],
  ])
  const ruffle = makeWobble(seed + 1, [
    [11, 0.7],
    [7, 0.3],
  ])
  const crinkle = makeWobble(seed + 2, [
    [37, 0.6],
    [23, 0.4],
  ])
  // da borda para o centro, para a face de cima ficar virada para cima
  const displace: Displace = (p, phi, t) => {
    const k = 1 + outline(phi)
    p.x *= k
    p.z *= k
    const r = 1 - t
    const edge = smoothstep(0.45, 1, r)
    p.y = 0.03 * (1 - r * r) + edge * (0.05 * ruffle(phi) + 0.016 * crinkle(phi * 1.0) * edge) + edge * edge * 0.035
  }
  const geometry = revolve((t) => [(1 - t) * radius, 0], 18, segments, displace, 'planar', radius * 1.12)
  paintRadial(geometry, radius * 1.1, [
    [0, '#dfe9a0'],
    [0.45, '#9ccc55'],
    [0.85, '#5fa52f'],
    [1, '#47861f'],
  ])
  return geometry
}

const lettuceMaterial = () =>
  cached('alface-material', () => new MeshStandardMaterial({ vertexColors: true, map: lettuceTexture(), side: DoubleSide, roughness: 0.55 }))

export function Lettuce({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const leaves = useMemo(
    () => [
      cached(`folha-a-${seed}-${detail.segments}`, () => leafGeometry(seed, 1.2, Math.round(detail.segments * 1.4))),
      cached(`folha-b-${seed}-${detail.segments}`, () => leafGeometry(seed + 9, 1.1, Math.round(detail.segments * 1.4))),
    ],
    [seed, detail.segments],
  )
  return (
    <group>
      <mesh geometry={leaves[0]} material={lettuceMaterial()} position-y={0.02} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={leaves[1]} material={lettuceMaterial()} position-y={0.06} rotation-y={0.7} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}

// ----- tomate -----

function sliceMaterials(detail: Detail) {
  return cached(`tomate-materiais-${detail.physical}`, () => {
    const face = detail.physical
      ? new MeshPhysicalMaterial({ map: tomatoTexture(), roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 })
      : new MeshStandardMaterial({ map: tomatoTexture(), roughness: 0.32 })
    const skin = new MeshStandardMaterial({ color: '#c3261b', roughness: 0.28 })
    return { face, skin }
  })
}

export function Tomato({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const slices = useMemo(() => {
    const rand = seededRandom(seed)
    return [0, 1, 2].map((k) => {
      const angle = (k / 3) * Math.PI * 2 + rand() * 0.4
      const wobble = makeWobble(seed + k, [
        [3, 0.03],
        [5, 0.02],
      ])
      const displace: Displace = (p, phi) => {
        const s = 1 + wobble(phi)
        p.x *= s
        p.z *= s
      }
      return {
        parts: discParts(0.5, 0.1, Math.round(detail.segments * 0.7), displace),
        position: new Vector3(Math.cos(angle) * 0.5, k * 0.012, Math.sin(angle) * 0.5),
        tilt: [(rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08] as [number, number, number],
      }
    })
  }, [seed, detail.segments])
  useEffect(
    () => () => slices.forEach((slice) => Object.values(slice.parts).forEach((geometry) => geometry.dispose())),
    [slices],
  )
  const { face, skin } = sliceMaterials(detail)
  return (
    <group>
      {slices.map((slice, k) => (
        <group key={k} position={slice.position} rotation={slice.tilt}>
          <mesh geometry={slice.parts.side} material={skin} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
          <mesh geometry={slice.parts.top} material={face} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
          <mesh geometry={slice.parts.bottom} material={face} dispose={null} />
        </group>
      ))}
    </group>
  )
}

// ----- cebola roxa -----

// Anel fino: roxo por fora e quase branco por dentro, como a cebola cortada.
function onionRing(radius: number) {
  return cached(`anel-cebola-${radius}`, () => {
    const geometry = new TorusGeometry(radius, 0.026, 6, 44)
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    const colors = new Float32Array(position.count * 3)
    const outside = new Color('#7d2f6c')
    const inside = new Color('#f1dcea')
    const c = new Color()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const y = position.getY(i)
      const d = Math.hypot(x, y) || 1
      const facing = (normal.getX(i) * x + normal.getY(i) * y) / d
      c.copy(inside).lerp(outside, smoothstep(-0.2, 0.6, facing))
      colors.set([c.r, c.g, c.b], i * 3)
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return geometry
  })
}

const onionMaterial = () => cached('cebola-material', () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }))

export function Onion({ id }: { id: string }) {
  const detail = useDetail()
  const rings = useMemo(() => {
    const rand = seededRandom(hashString(id))
    const radii = [0.44, 0.36, 0.28, 0.4, 0.22, 0.32]
    return radii.map((radius, k) => {
      const angle = rand() * Math.PI * 2
      const spread = 0.15 + rand() * 0.4
      return {
        geometry: onionRing(radius),
        position: [Math.cos(angle) * spread, 0.022 + (k % 3) * 0.014, Math.sin(angle) * spread] as [number, number, number],
        rotation: [Math.PI / 2 + (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.12, 0] as [number, number, number],
      }
    })
  }, [id])
  return (
    <group>
      {rings.map((ring, k) => (
        <mesh key={k} geometry={ring.geometry} material={onionMaterial()} position={ring.position} rotation={ring.rotation} scale={[1, 1, 0.6]} castShadow={detail.shadows} dispose={null} />
      ))}
    </group>
  )
}

// ----- picles -----

function pickleMaterials() {
  return cached('picles-materiais', () => ({
    face: new MeshStandardMaterial({ map: pickleTexture(), roughness: 0.4 }),
    skin: new MeshStandardMaterial({ color: '#3f5c17', roughness: 0.45 }) as Material,
  }))
}

export function Pickles({ id }: { id: string }) {
  const detail = useDetail()
  const parts = useMemo(
    () =>
      cached(`picles-${detail.segments}`, () => {
        const crinkle: Displace = (p, phi) => {
          const s = 1 + 0.07 * Math.sin(phi * 14)
          p.x *= s
          p.z *= s
        }
        return discParts(0.25, 0.04, Math.round(detail.segments * 0.8), crinkle)
      }),
    [detail.segments],
  )
  const chips = useMemo(() => {
    const rand = seededRandom(hashString(id))
    return Array.from({ length: 5 }, (_, k) => {
      const angle = (k / 5) * Math.PI * 2 + rand() * 0.5
      const spread = k === 4 ? 0.05 : 0.42 + rand() * 0.2
      return {
        position: [Math.cos(angle) * spread, 0.008 + (k % 2) * 0.012, Math.sin(angle) * spread] as [number, number, number],
        rotation: [(rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1] as [number, number, number],
      }
    })
  }, [id])
  const { face, skin } = pickleMaterials()
  return (
    <group>
      {chips.map((chip, k) => (
        <group key={k} position={chip.position} rotation={chip.rotation}>
          <mesh geometry={parts.side} material={skin} dispose={null} />
          <mesh geometry={parts.top} material={face} castShadow={detail.shadows} dispose={null} />
          <mesh geometry={parts.bottom} material={face} dispose={null} />
        </group>
      ))}
    </group>
  )
}
