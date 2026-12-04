import { useEffect, useMemo } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { hashString, seededRandom } from '../../lib/random'
import { makeWobble, revolve, ringSection, type Displace } from '../geometry'
import { makeNoise3D, smoothstep } from '../procedural'
import { useDetail, type Detail } from '../quality'
import { bakeSurface } from '../surfaces/bake'

const cache = new Map<string, unknown>()
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

// Pinta a peça inteira de uma cor (para juntar partes de cores diferentes numa malha só).
function paint(geometry: BufferGeometry, hex: string) {
  const color = new Color(hex)
  const count = geometry.getAttribute('position').count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) colors.set([color.r, color.g, color.b], i * 3)
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

// Pontos repetidos na emenda da malha (onde o anel fecha) ganham a mesma normal,
// para não aparecer um risco na luz.
function weldNormals(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const groups = new Map<string, number[]>()
  for (let i = 0; i < position.count; i++) {
    const key = `${position.getX(i).toFixed(4)},${position.getY(i).toFixed(4)},${position.getZ(i).toFixed(4)}`
    const list = groups.get(key)
    if (list) list.push(i)
    else groups.set(key, [i])
  }
  const sum = new Vector3()
  groups.forEach((list) => {
    if (list.length < 2) return
    sum.set(0, 0, 0)
    list.forEach((i) => sum.add(new Vector3().fromBufferAttribute(normal, i)))
    sum.normalize()
    list.forEach((i) => normal.setXYZ(i, sum.x, sum.y, sum.z))
  })
  normal.needsUpdate = true
}

// ----- bacon -----

// Fatia comprida e frita: ondula sem regularidade, entorta para os lados, as bordas franzem
// (a gordura encolhe diferente da carne), a largura e a espessura variam e as pontas sobem.
function baconStrip(seed: number, segments: number) {
  const rand = seededRandom(seed)
  const geometry = new BoxGeometry(2.15, 0.028, 0.34, segments, 1, 8)
  const position = geometry.getAttribute('position')
  const lumpy = makeNoise3D(seed)
  const phase = Array.from({ length: 6 }, () => rand() * Math.PI * 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const along = x / 1.075
    const wave = 0.05 * Math.sin(x * 5.2 + phase[0]) + 0.02 * Math.sin(x * 11.5 + phase[1]) + 0.05 * lumpy(x * 1.6, 0, 3.3, 2)
    const twist = 0.16 * Math.sin(x * 2.1 + phase[2])
    const frill = 0.03 * Math.sin(x * 17 + (z > 0 ? phase[3] : phase[4])) * smoothstep(0.08, 0.17, Math.abs(z))
    const width = 1 + 0.07 * Math.sin(x * 3.3 + phase[5]) + 0.08 * lumpy(x * 4, 7.1, z * 4, 1) - 0.14 * Math.abs(along) ** 4
    const thick = 1 + 0.7 * lumpy(x * 6, 1.7, z * 6, 2)
    const lift = 0.035 * Math.abs(along) ** 5
    position.setXYZ(i, x, y * thick + wave + z * twist + frill + lift, z * width + 0.035 * Math.sin(x * 2.6 + phase[2]))
  }
  geometry.computeVertexNormals()
  return geometry
}

function baconMaterial(detail: Detail) {
  const size: [number, number] = detail.mode === 'leve' ? [512, 80] : [1024, 160]
  return cached(`bacon-material-${detail.physical}-${size[0]}`, () => {
    const surface = bakeSurface('bacon', [], size)
    const common = { map: surface.map, bumpMap: surface.bump, bumpScale: 2.2, roughnessMap: surface.rough, roughness: 1 }
    // a gordura derretida deixa um verniz brilhante por cima
    return detail.physical ? new MeshPhysicalMaterial({ ...common, clearcoat: 0.35, clearcoatRoughness: 0.3 }) : new MeshStandardMaterial(common)
  })
}

export function Bacon({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const segments = detail.mode === 'leve' ? 48 : 96
  const strips = useMemo(() => [baconStrip(seed, segments), baconStrip(seed + 7, segments)], [seed, segments])
  useEffect(() => () => strips.forEach((strip) => strip.dispose()), [strips])
  const turn = ((seed % 100) / 100) * Math.PI
  const material = baconMaterial(detail)
  return (
    <group rotation-y={turn}>
      <mesh geometry={strips[0]} material={material} position-y={0.045} rotation-y={0.55} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={strips[1]} material={material} position-y={0.07} rotation={[0, -0.6 + Math.PI, 0]} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}

// ----- ovo frito -----

const YOLK = { x: 0.14, z: -0.1, y: 0.034, radius: 0.29, height: 0.11 }

// Clara: contorno de mancha (o ovo escorreu na chapa), fina e rendada na borda, estufada em
// volta da gema e com ondinhas de onde borbulhou.
function eggWhite(seed: number, segments: number) {
  const outline = makeWobble(seed, [
    [2, 0.08],
    [3, 0.07],
    [5, 0.04],
    [8, 0.025],
    [13, 0.015],
    [21, 0.008],
  ])
  const ripple = makeNoise3D(seed + 1)
  // da borda (t = 0) para o centro, para a face de cima ficar virada para cima
  const displace: Displace = (p, phi, t) => {
    const k = 1 + outline(phi)
    p.x = p.x * k + 0.06
    p.z = p.z * k - 0.04
    const puff = smoothstep(0.75, 0.32, Math.hypot(p.x - YOLK.x, p.z - YOLK.z))
    p.y = 0.006 + 0.026 * smoothstep(0, 0.5, t) + 0.024 * puff + 0.008 * (ripple(p.x * 5, 0, p.z * 5, 2) + 0.5) * smoothstep(0, 0.3, t)
  }
  return revolve((t) => [(1 - t) * 0.98, 0], 20, segments, displace, 'rest', 0.98)
}

// Gema: cúpula um pouco achatada que encontra a clara sem degrau, laranja no alto,
// amarela na beirada e com um véu claro de clara bem no pé.
function yolkGeometry(segments: number) {
  const profile = (t: number): [number, number] => {
    const r = (1 - t) * YOLK.radius * 1.06
    const q = Math.min(1, r / YOLK.radius)
    return [r, YOLK.height * Math.max(0, 1 - q * q) ** 0.55 - 0.012 * smoothstep(0.92, 1.06, r / YOLK.radius)]
  }
  const geometry = revolve(profile, 18, segments)
  const uv = geometry.getAttribute('uv')
  const colors = new Float32Array(uv.count * 3)
  const top = new Color('#f2960f')
  const rim = new Color('#f7bb2a')
  const veil = new Color('#f6dc96')
  const c = new Color()
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getY(i)
    c.copy(veil).lerp(rim, smoothstep(0.02, 0.16, t)).lerp(top, smoothstep(0.3, 0.9, t))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function eggMaterials(detail: Detail) {
  const size = detail.mode === 'leve' ? 256 : 512
  return cached(`ovo-materiais-${detail.physical}-${size}`, () => {
    const surface = bakeSurface('ovo-clara', [], size)
    const common = { map: surface.map, bumpMap: surface.bump, bumpScale: 1.6, roughnessMap: surface.rough, roughness: 1, side: DoubleSide }
    return {
      white: detail.physical ? new MeshPhysicalMaterial({ ...common, clearcoat: 0.4, clearcoatRoughness: 0.2 }) : new MeshStandardMaterial(common),
      // a gema é úmida e um pouco translúcida: verniz forte e um brilho próprio quente
      yolk: detail.physical
        ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#ff8a00', emissiveIntensity: 0.06 })
        : new MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: '#ff8a00', emissiveIntensity: 0.06 }),
    }
  })
}

export function Egg({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const white = useMemo(() => cached(`clara-${seed}-${detail.segments}`, () => eggWhite(seed, detail.segments)), [seed, detail.segments])
  const yolk = useMemo(() => cached(`gema-${detail.segments}`, () => yolkGeometry(Math.round(detail.segments * 0.6))), [detail.segments])
  const materials = eggMaterials(detail)
  return (
    <group>
      <mesh geometry={white} material={materials.white} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={yolk} material={materials.yolk} position={[YOLK.x, YOLK.y, YOLK.z]} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}

// ----- onion rings empanadas -----

// Anel empanado: o anel não é redondo certinho e a massa forma calombos e lascas. O que
// salta fritou mais: fica mais escuro.
function breadedRing(seed: number, radial: number, tubular: number) {
  const geometry: BufferGeometry = new TorusGeometry(0.33, 0.1, radial, tubular)
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const lumps = makeNoise3D(seed)
  const flakes = makeNoise3D(seed + 1)
  const p = new Vector3()
  const raised = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const swell = 1 + 0.04 * Math.sin(2 * Math.atan2(p.y, p.x) + seed)
    const bump = 0.03 * lumps(p.x * 7, p.y * 7, p.z * 7, 3) + 0.016 * Math.abs(flakes(p.x * 16, p.y * 16, p.z * 16, 2))
    raised[i] = bump
    position.setXYZ(i, p.x * swell + normal.getX(i) * bump, p.y * swell + normal.getY(i) * bump, p.z + normal.getZ(i) * bump)
  }
  geometry.computeVertexNormals()
  weldNormals(geometry)
  const colors = new Float32Array(position.count * 3)
  const base = new Color('#ffffff')
  const fried = new Color('#c48552')
  const c = new Color()
  for (let i = 0; i < position.count; i++) {
    c.copy(base).lerp(fried, smoothstep(-0.004, 0.022, raised[i]))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function ringMaterial(detail: Detail) {
  const size: [number, number] = detail.mode === 'leve' ? [256, 80] : [512, 160]
  return cached(`empanado-material-${detail.physical}-${size[0]}`, () => {
    const surface = bakeSurface('empanado', [], size)
    const common = { map: surface.map, bumpMap: surface.bump, bumpScale: 3, roughnessMap: surface.rough, roughness: 1, vertexColors: true }
    return detail.physical ? new MeshPhysicalMaterial({ ...common, clearcoat: 0.2, clearcoatRoughness: 0.4 }) : new MeshStandardMaterial(common)
  })
}

export function OnionRings({ id }: { id: string }) {
  const detail = useDetail()
  const seed = hashString(id)
  const [radial, tubular] = detail.mode === 'leve' ? [10, 40] : [18, 72]
  const rings = useMemo(() => {
    const rand = seededRandom(seed)
    const spots: [number, number, number][] = [
      [-0.4, 0.075, 0.24],
      [0.42, 0.075, 0.2],
      [0.02, 0.1, -0.4],
    ]
    return spots.map((spot, k) => ({
      geometry: cached(`anel-empanado-${k}-${tubular}`, () => breadedRing(k + 3, radial, tubular)),
      position: spot,
      rotation: [Math.PI / 2 + (rand() - 0.5) * 0.25, (rand() - 0.5) * 0.25, rand() * Math.PI] as [number, number, number],
    }))
  }, [seed, radial, tubular])
  const material = ringMaterial(detail)
  return (
    <group>
      {rings.map((ring, k) => (
        <mesh key={k} geometry={ring.geometry} material={material} position={ring.position} rotation={ring.rotation} scale={[1, 1, 0.78]} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      ))}
    </group>
  )
}

// ----- jalapeño -----

const PEPPER = { outer: 0.17, wall: 0.05, thick: 0.026 }

// Rodela de pimenta: a parede verde (casca lustrosa por fora, polpa mais clara no corte) e o
// oco no meio, por onde dá para ver o que está embaixo.
function pepperRing(seed: number, segments: number) {
  const outline = makeWobble(seed, [
    [3, 0.07],
    [2, 0.03],
    [5, 0.02],
  ])
  const { section, q } = ringSection(PEPPER.outer - PEPPER.wall / 2, PEPPER.wall, PEPPER.thick)
  const displace: Displace = (p, phi) => {
    const k = 1 + outline(phi)
    p.x *= k
    p.z *= k
  }
  const geometry = revolve(section, 24, segments, displace)
  const uv = geometry.getAttribute('uv')
  const colors = new Float32Array(uv.count * 3)
  const inner = new Color('#c9da98')
  const flesh = new Color('#79a83e')
  const under = new Color('#3f7420')
  const skin = new Color('#2a5615')
  const c = new Color()
  for (let i = 0; i < uv.count; i++) {
    const at = q(uv.getY(i))
    c.copy(inner)
      .lerp(flesh, smoothstep(0.1, 0.4, at))
      .lerp(under, smoothstep(0.7, 0.88, at))
      .lerp(skin, smoothstep(0.88, 0.97, at))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

// O miolo: a placenta clara, presa na parede por duas ou três nervuras, e as sementes chatas
// espalhadas em volta, umas meio de lado.
function pepperCore(seed: number) {
  const rand = seededRandom(seed)
  const reach = (PEPPER.outer - PEPPER.wall) * 0.95
  const parts: BufferGeometry[] = [
    paint(
      new CylinderGeometry(0.046, 0.05, 0.014, 18)
        .scale(1, 1, 0.7 + rand() * 0.3)
        .translate((rand() - 0.5) * 0.02, 0.009, (rand() - 0.5) * 0.02),
      '#e9e3bd',
    ),
  ]
  const ribs = 2 + Math.floor(rand() * 2)
  for (let k = 0; k < ribs; k++) {
    const angle = (k / ribs) * Math.PI * 2 + rand() * 0.8
    parts.push(paint(new BoxGeometry(reach, 0.012, 0.014).translate(reach / 2, 0.008, 0).rotateY(-angle), '#dfe0b0'))
  }
  const seeds = 5 + Math.floor(rand() * 3)
  for (let k = 0; k < seeds; k++) {
    const angle = rand() * Math.PI * 2
    const r = 0.03 + rand() * 0.045
    parts.push(
      paint(
        new CylinderGeometry(0.019, 0.019, 0.006, 12)
          .rotateX((rand() - 0.5) * 1.2)
          .rotateZ((rand() - 0.5) * 1.2)
          .translate(Math.cos(angle) * r, 0.016 + rand() * 0.006, Math.sin(angle) * r),
        '#f2e4b0',
      ),
    )
  }
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return merged
}

function jalapenoMaterials(detail: Detail) {
  return cached(`jalapeno-materiais-${detail.physical}`, () => ({
    // em conserva: tudo molhado e brilhante
    ring: detail.physical
      ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.1 })
      : new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }),
    core: detail.physical
      ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.25 })
      : new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
  }))
}

export function Jalapeno({ id }: { id: string }) {
  const detail = useDetail()
  const segments = Math.round(detail.segments * 0.7)
  const variants = useMemo(
    () => [0, 1, 2].map((k) => cached(`jalapeno-${k}-${segments}`, () => ({ ring: pepperRing(k + 21, segments), core: pepperCore(k + 31) }))),
    [segments],
  )
  const materials = jalapenoMaterials(detail)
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
      {slices.map((slice, k) => {
        const variant = variants[k % 3]
        return (
          <group key={k} position={slice.position} rotation={slice.rotation}>
            <mesh geometry={variant.ring} material={materials.ring} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
            <mesh geometry={variant.core} material={materials.core} castShadow={detail.shadows} dispose={null} />
          </group>
        )
      })}
    </group>
  )
}
