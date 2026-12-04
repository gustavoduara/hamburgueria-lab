import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, type Material } from 'three'
import { hashString, seededRandom } from '../../lib/random'
import { discParts, makeWobble, revolve, type Displace } from '../geometry'
import { makeNoise3D, smoothstep } from '../procedural'
import { useDetail, type Detail } from '../quality'
import { bakeSurface } from '../surfaces/bake'
import { clamp } from '../time'

const cache = new Map<string, unknown>()
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

const textureSize = (detail: Detail) => (detail.mode === 'leve' ? 256 : 512)

// Material das faces cortadas: textura calculada (cor, relevo e brilho), um verniz de
// umidade e um pouco de luz própria na cor da peça, imitando a luz que atravessa a polpa.
function wetMaterial(surface: ReturnType<typeof bakeSurface>, detail: Detail, bumpScale: number, glow: number, coat: number) {
  const common = {
    map: surface.map,
    bumpMap: surface.bump,
    bumpScale,
    roughnessMap: surface.rough,
    roughness: 1,
    emissiveMap: surface.map,
    emissive: new Color('#ffffff'),
    emissiveIntensity: glow,
  }
  return detail.physical ? new MeshPhysicalMaterial({ ...common, clearcoat: coat, clearcoatRoughness: 0.1 }) : new MeshStandardMaterial(common)
}

// ----- alface crespa -----

// Folha rasgada: contorno irregular, a superfície toda acolchoada e a borda crespa, com
// babados miúdos que sobem e descem. O que passa da carne cai um pouco, com o peso.
function leafGeometry(seed: number, radius: number, segments: number) {
  const outline = makeWobble(seed, [
    [2, 0.05],
    [3, 0.06],
    [5, 0.04],
    [9, 0.02],
    [17, 0.01],
  ])
  const ruffle = makeWobble(seed + 1, [
    [13, 0.5],
    [21, 0.32],
    [8, 0.3],
  ])
  const frill = makeWobble(seed + 2, [
    [29, 0.6],
    [43, 0.45],
  ])
  const quilt = makeNoise3D(seed + 3)
  // da borda para o centro, para a face de cima ficar virada para cima
  const displace: Displace = (p, phi, t) => {
    const k = 1 + outline(phi)
    p.x *= k
    p.z *= k
    const r = 1 - t
    const reach = Math.hypot(p.x, p.z)
    const edge = smoothstep(0.55, 1, r)
    const wave = edge * edge * (0.06 * ruffle(phi) + 0.032 * frill(phi) * edge)
    const droop = 0.09 * smoothstep(0.95, 1.4, reach) ** 1.5
    p.y = 0.022 * (1 - r * r) + 0.02 * (quilt(p.x * 3.2, 0, p.z * 3.2, 2) + 0.5) + wave - droop
  }
  return revolve((t) => [(1 - t) * radius, 0], 24, segments, displace, 'rest', radius)
}

function lettuceMaterial(detail: Detail) {
  const size = textureSize(detail)
  return cached(`alface-material-${detail.physical}-${size}`, () => {
    const surface = bakeSurface('alface', [], size)
    const common = {
      map: surface.map,
      bumpMap: surface.bump,
      bumpScale: 3.5,
      roughnessMap: surface.rough,
      roughness: 1,
      side: DoubleSide,
      // a folha é fina e deixa a luz passar: um pouco de brilho próprio na cor dela
      emissiveMap: surface.map,
      emissive: new Color('#ffffff'),
      emissiveIntensity: 0.07,
    }
    return detail.physical
      ? new MeshPhysicalMaterial({ ...common, clearcoat: 0.3, clearcoatRoughness: 0.35, sheen: 0.3, sheenColor: new Color('#e4ffb0'), sheenRoughness: 0.5 })
      : new MeshStandardMaterial(common)
  })
}

export function Lettuce({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const segments = Math.round(detail.segments * 2.5)
  const leaves = useMemo(
    () => [
      cached(`folha-a-${seed}-${segments}`, () => leafGeometry(seed, 1.2, segments)),
      cached(`folha-b-${seed}-${segments}`, () => leafGeometry(seed + 9, 1.1, segments)),
    ],
    [seed, segments],
  )
  const material = lettuceMaterial(detail)
  return (
    <group>
      <mesh geometry={leaves[0]} material={material} position-y={0.02} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={leaves[1]} material={material} position-y={0.06} rotation-y={2.3} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}

// ----- tomate -----

function sliceMaterials(detail: Detail) {
  const size = textureSize(detail)
  return cached(`tomate-materiais-${detail.physical}-${size}`, () => {
    // um tomate com três gomos e outro com quatro, para as rodelas não saírem iguais
    const faces = [3, 4].map((locules) => wetMaterial(bakeSurface('tomate', [locules], size), detail, 1.6, 0.06, 0.85))
    const skin = detail.physical
      ? new MeshPhysicalMaterial({ color: '#b51c0d', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 })
      : new MeshStandardMaterial({ color: '#b51c0d', roughness: 0.25 })
    return { faces, skin }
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
        [2, 0.025],
        [3, 0.03],
        [5, 0.015],
      ])
      const displace: Displace = (p, phi) => {
        const s = 1 + wobble(phi)
        p.x *= s
        p.z *= s
      }
      return {
        parts: discParts(0.52, 0.09, Math.round(detail.segments * 0.7), displace, { bulge: 0.03 }),
        face: (k + seed) % 2,
        position: new Vector3(Math.cos(angle) * 0.5, k * 0.012, Math.sin(angle) * 0.5),
        tilt: [(rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08] as [number, number, number],
      }
    })
  }, [seed, detail.segments])
  useEffect(
    () => () => slices.forEach((slice) => Object.values(slice.parts).forEach((geometry) => geometry.dispose())),
    [slices],
  )
  const { faces, skin } = sliceMaterials(detail)
  return (
    <group>
      {slices.map((slice, k) => (
        <group key={k} position={slice.position} rotation={slice.tilt}>
          <mesh geometry={slice.parts.side} material={skin} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
          <mesh geometry={slice.parts.top} material={faces[slice.face]} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
          <mesh geometry={slice.parts.bottom} material={faces[slice.face]} dispose={null} />
        </group>
      ))}
    </group>
  )
}

// ----- cebola roxa -----

const BAND_W = 0.046 // espessura de cada camada da cebola
const BAND_H = 0.03 // espessura da fatia

// Um anel cortado: a camada da cebola, com seção quase retangular. Roxo na pele de fora,
// branco por dentro, e o corte de cima e de baixo passando de um tom ao outro.
function onionBand(seed: number, radius: number, segments: number) {
  const outline = makeWobble(seed, [
    [2, 0.035],
    [3, 0.02],
    [5, 0.01],
  ])
  const sag = makeWobble(seed + 5, [
    [2, 0.0025],
    [3, 0.0015],
  ])
  const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.4
  // a seção começa no meio da face de dentro e dá a volta por baixo, por fora e por cima
  const section = (t: number): [number, number] => {
    const theta = Math.PI + t * Math.PI * 2
    return [radius + (BAND_W / 2) * round(Math.cos(theta)), (BAND_H / 2) * (1 + round(Math.sin(theta)))]
  }
  const displace: Displace = (p, phi) => {
    const k = 1 + outline(phi)
    p.x *= k
    p.z *= k
    p.y += sag(phi)
  }
  const geometry = revolve(section, 28, segments, displace)
  const uv = geometry.getAttribute('uv')
  const colors = new Float32Array(uv.count * 3)
  const white = new Color('#efe4ee')
  const lilac = new Color('#cf98c6')
  const purple = new Color('#76205f')
  const c = new Color()
  for (let i = 0; i < uv.count; i++) {
    const q = clamp((section(uv.getY(i))[0] - (radius - BAND_W / 2)) / BAND_W)
    c.copy(white)
      .lerp(lilac, smoothstep(0.35, 0.8, q))
      .lerp(purple, smoothstep(0.72, 0.98, q))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function onionMaterial(detail: Detail) {
  return cached(`cebola-material-${detail.physical}`, () =>
    detail.physical
      ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.15 })
      : new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }),
  )
}

// Duas rodelas com os anéis já se soltando um pouco uns dos outros. A segunda deita
// inclinada por cima da primeira onde as duas se cruzam.
const onionSlices = [
  { center: [-0.24, 0.1], radii: [0.47, 0.42, 0.37, 0.32], y: 0, tilt: [0, 0] },
  { center: [0.3, -0.14], radii: [0.44, 0.39, 0.34], y: 0.022, tilt: [-0.016, -0.037] },
] as const

export function Onion({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const segments = Math.round(detail.segments * 0.9)
  const slices = useMemo(() => {
    const rand = seededRandom(seed)
    return onionSlices.map((slice, s) => ({
      ...slice,
      rings: slice.radii.map((radius, k) => ({
        geometry: cached(`anel-cebola-${s}-${k}-${segments}`, () => onionBand(s * 10 + k, radius, segments)),
        offset: [(rand() - 0.5) * 0.03, (rand() - 0.5) * 0.03] as const,
      })),
    }))
  }, [seed, segments])
  const material = onionMaterial(detail)
  return (
    <group rotation-y={(seed % 628) / 100}>
      {slices.map((slice, s) => (
        <group key={s} position={[slice.center[0], slice.y, slice.center[1]]} rotation={[slice.tilt[0], 0, slice.tilt[1]]}>
          {slice.rings.map((ring, k) => (
            <mesh key={k} geometry={ring.geometry} material={material} position={[ring.offset[0], 0, ring.offset[1]]} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
          ))}
        </group>
      ))}
    </group>
  )
}

// ----- picles -----

// Rodela de picles com corte ondulado: as duas faces ondulam juntas (a lâmina é ondulada)
// e a casca acompanha a onda. Cada rodela gira, então a onda aponta para lados diferentes.
function pickleChip(seed: number, segments: number, rows: number) {
  const wobble = makeWobble(seed, [
    [2, 0.03],
    [3, 0.025],
    [5, 0.01],
  ])
  const crinkle: Displace = (p, phi) => {
    const k = 1 + wobble(phi)
    p.x *= k
    p.z *= k
    p.y += 0.008 * Math.sin((p.x / 0.085) * Math.PI * 2)
  }
  return discParts(0.25, 0.04, segments, crinkle, { rows })
}

function pickleMaterials(detail: Detail) {
  const size = detail.mode === 'leve' ? 128 : 256
  return cached(`picles-materiais-${detail.physical}-${size}`, () => ({
    face: wetMaterial(bakeSurface('picles', [], size), detail, 1.2, 0.06, 0.8),
    skin: (detail.physical
      ? new MeshPhysicalMaterial({ color: '#3a521a', roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 })
      : new MeshStandardMaterial({ color: '#3a521a', roughness: 0.38 })) as Material,
  }))
}

export function Pickles({ id }: { id: string }) {
  const detail = useDetail()
  const segments = Math.round(detail.segments * 0.8)
  const rows = detail.mode === 'leve' ? 10 : 16
  const variants = useMemo(
    () => [0, 1].map((k) => cached(`picles-${k}-${segments}-${rows}`, () => pickleChip(k + 4, segments, rows))),
    [segments, rows],
  )
  const chips = useMemo(() => {
    const rand = seededRandom(hashString(id))
    return Array.from({ length: 5 }, (_, k) => {
      const angle = (k / 5) * Math.PI * 2 + rand() * 0.5
      const spread = k === 4 ? 0.05 : 0.42 + rand() * 0.2
      return {
        position: [Math.cos(angle) * spread, 0.008 + (k % 2) * 0.008, Math.sin(angle) * spread] as [number, number, number],
        rotation: [(rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1] as [number, number, number],
      }
    })
  }, [id])
  const { face, skin } = pickleMaterials(detail)
  return (
    <group>
      {chips.map((chip, k) => {
        const parts = variants[k % 2]
        return (
          <group key={k} position={chip.position} rotation={chip.rotation}>
            <mesh geometry={parts.side} material={skin} dispose={null} />
            <mesh geometry={parts.top} material={face} castShadow={detail.shadows} dispose={null} />
            <mesh geometry={parts.bottom} material={face} dispose={null} />
          </group>
        )
      })}
    </group>
  )
}
