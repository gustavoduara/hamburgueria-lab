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
  InstancedBufferAttribute,
  Vector3,
  type Material,
} from 'three'
import type { BunId } from '../../data/ingredients'
import { hashString, seededRandom } from '../../lib/random'
import { makeWobble, revolve, surfaceNormal, surfacePoint, type Displace, type Profile } from '../geometry'
import { useDetail, type Detail } from '../quality'
import { clamp, easeOutBack, now } from '../time'
import { useActivity } from '../activity'
import { makeTexture } from '../textures'
import { drawMark } from '../../brand/drawLogo'
import { palette } from '../../house'
import { isPressed, PRESSED } from '../../burger/layers'
import { makeNoise3D } from '../procedural'
import { bakeSurface } from '../surfaces/bake'
import { BOTTOM_H, TOP_H, bottomProfile, crumbProfile, topProfile } from './bunShapes'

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
  brioche: { top: '#7f3c12', mid: '#b8641f', band: '#e9b46a', crumb: '#f3dba8', roughness: 0.36, clearcoat: 0.5, topping: 'gergelim', seed: '#f2e4c4' },
  australiano: { top: '#2f170c', mid: '#4a2a17', band: '#764528', crumb: '#c4966a', roughness: 0.52, clearcoat: 0.2, topping: 'fuba', seed: '#e2c287' },
  carvao: { top: '#100d0c', mid: '#1c1816', band: '#36302c', crumb: '#5a514b', roughness: 0.4, clearcoat: 0.38, topping: 'gergelim', seed: '#f1e6cf' },
  batata: { top: '#c07f1c', mid: '#dfa23a', band: '#f4d27e', crumb: '#f9e4b0', roughness: 0.55, clearcoat: 0.15, topping: null, seed: '#ffffff' },
  // prensado: dourado de chapa em cima, claro e fosco no resto
  xis: { top: '#a8662a', mid: '#d3a05a', band: '#f0d6a2', crumb: '#f9ebca', roughness: 0.6, clearcoat: 0.08, topping: null, seed: '#ffffff' },
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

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
  const soft = makeNoise3D(seed + 2)
  return (p, phi) => {
    const k = 1 + round(phi)
    p.x *= k
    p.z *= k
    if (lumpy && p.y > 0.15) {
      p.y += lump(phi) * (p.y - 0.15) * 0.22
      // massa que cresceu no forno: ondulações suaves, nunca uma cúpula perfeita
      const n = soft(p.x * 2.4, p.y * 2.4, p.z * 2.4, 3)
      const k2 = 1 + n * 0.03
      p.x *= k2
      p.z *= k2
      p.y += n * 0.04 * ((p.y - 0.15) / (TOP_H - 0.15))
    } else {
      const n = soft(p.x * 3, p.y * 3, p.z * 3, 2)
      p.x *= 1 + n * 0.012
      p.z *= 1 + n * 0.012
    }
  }
}

// Cor de forno pintada direto nos vértices: faixa clara embaixo, topo mais dourado.
const ovenSpots = makeNoise3D(4242)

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
    // manchas de forno: o calor não doura tudo por igual
    const spot = ovenSpots(position.getX(i) * 3.2, position.getY(i) * 3.2, position.getZ(i) * 3.2, 3)
    if (part === 'top') {
      if (t < 0.15) c.copy(crumb)
      else {
        const h = clamp((y - 0.14) / (TOP_H - 0.14) + spot * 0.35)
        c.copy(band).lerp(mid, smoothstep(0.02, 0.32, h)).lerp(top, smoothstep(0.38, 1.05, h))
        // a beirada de baixo da cúpula é a faixa mais clara (onde um pão encostou no outro)
        if (t < 0.34) c.lerp(band, 0.35)
      }
    } else {
      c.copy(mid).lerp(band, smoothstep(0.45, 0.97, y / BOTTOM_H + spot * 0.3))
      // o fundo assou encostado na forma: mais escuro
      if (t < 0.2) c.lerp(top, 0.45)
    }
    const jitter = 1 + spot * 0.12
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

// Casca: cor de forno nos vértices, poros e rachaduras finas na textura, brilho de ovo
// pincelado só na cúpula (a faixa de baixo e a base são foscas) e um aveludado de pão.
function crustMaterial(id: BunId, detail: Detail, part: 'top' | 'bottom'): Material {
  const look = looks[id]
  const width = detail.mode === 'leve' ? 512 : 1024
  return cached(`casca-${id}-${part}-${detail.physical}-${width}`, () => {
    const glossy = look.clearcoat > 0.3 && part === 'top'
    const surface = bakeSurface('casca', [part, glossy], [width, width / 4])
    const common = {
      vertexColors: true,
      map: surface.map,
      bumpMap: surface.bump,
      bumpScale: 1.2,
      roughnessMap: surface.rough,
      roughness: part === 'top' ? 1 : 1.15,
    }
    return detail.physical
      ? new MeshPhysicalMaterial({
          ...common,
          clearcoat: part === 'top' ? look.clearcoat : 0.08,
          clearcoatRoughness: 0.32,
          sheen: 0.35,
          sheenRoughness: 0.6,
          sheenColor: new Color('#ffd9a0'),
        })
      : new MeshStandardMaterial(common)
  })
}

// Gergelim: semente achatada em forma de gota, não uma bolinha.
function seedGeometry() {
  const geometry = new SphereGeometry(1, 10, 6)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    // uma ponta afina, a outra fica arredondada
    const taper = x > 0 ? 1 - x * 0.45 : 1
    position.setXYZ(i, x, position.getY(i) * taper, position.getZ(i) * taper)
  }
  geometry.computeVertexNormals()
  return geometry
}

const up = new Vector3(0, 1, 0)

// Sementes (ou fubá) espalhadas sobre a cúpula, cada uma deitada na superfície.
function toppingMesh(id: BunId, detail: Detail, profile: Profile, displace: Displace) {
  const look = looks[id]
  if (!look.topping) return null
  const fuba = look.topping === 'fuba'
  const count = fuba ? Math.round(detail.seeds * 1.8) : Math.round(detail.seeds * 1.5)
  return cached(`cobertura-${id}-${count}`, () => {
    const geometry = fuba ? new SphereGeometry(1, 5, 4) : seedGeometry()
    const material = new MeshStandardMaterial({ color: '#ffffff', roughness: fuba ? 0.9 : 0.45 })
    const mesh = new InstancedMesh(geometry, material, count)
    // cada semente com o seu tom: marfim, bege e algumas tostadas
    const tones = (fuba ? ['#e8cc93', '#d9b674', '#f0dcae'] : [look.seed, '#e9d4a8', '#dcbf86', '#f7eed8', '#c99a5a']).map((hex) => new Color(hex))
    const colors = new Float32Array(count * 3)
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
      const size = 0.8 + rand() * 0.45
      if (fuba) scale.set(0.02 + rand() * 0.012, 0.006, 0.016 + rand() * 0.01)
      else scale.set(0.034 * size, 0.011 * size, 0.019 * size)
      // meio enterradas na casca, como saem do forno
      position.addScaledVector(normal, fuba ? 0.003 : 0.004)
      matrix.compose(position, quaternion, scale)
      mesh.setMatrixAt(k, matrix)
      const tone = tones[Math.floor(rand() * tones.length)]
      colors.set([tone.r, tone.g, tone.b], k * 3)
    }
    mesh.instanceColor = new InstancedBufferAttribute(colors, 3)
    mesh.instanceMatrix.needsUpdate = true
    mesh.castShadow = false
    mesh.receiveShadow = true
    return mesh
  })
}

// Bandeirinha da casa espetada no pão, com a logo. Aparece com um pulinho.
const flagTexture = () =>
  makeTexture('bandeira', 256, 176, (ctx, w, h) => {
    ctx.fillStyle = palette.ketchup
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = palette.mustard
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, w - 12, h - 12)
    drawMark(ctx, w / 2 - 62, h / 2 - 62, 124)
  })
const stickGeometry = new CylinderGeometry(0.016, 0.016, 1, 8)
const flagGeometry = new PlaneGeometry(0.42, 0.29)
const stickMaterial = new MeshStandardMaterial({ color: '#d8b07a', roughness: 0.7 })
let flagMaterial: MeshStandardMaterial | null = null

function Flag({ top }: { top: number }) {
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
    <group ref={group} position={[0.22, top - 0.12, 0.08]} rotation={[0, 0.5, 0.06]}>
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
  const pressed = isPressed(variant)
  const topping = useMemo(() => toppingMesh(id, detail, topProfile, displace), [id, detail, displace])

  return (
    <group>
      <group scale={pressed ? [PRESSED.wide, PRESSED.top, PRESSED.wide] : 1}>
        <mesh geometry={geometry} material={crustMaterial(id, detail, 'top')} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
        {topping && <primitive object={topping} dispose={null} />}
      </group>
      {variant.includes('bandeira') && <Flag top={pressed ? TOP_H * PRESSED.top : TOP_H} />}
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
  // a casca do pão de cima já vai sendo preparada em segundo plano para a finalização
  useMemo(() => crustMaterial(id, detail, 'top'), [id, detail])
  const crumbSize = detail.mode === 'leve' ? 256 : 512
  const crumbMaterial = cached(`miolo-material-${id}-${toast === 'tostado'}-${crumbSize}`, () => {
    const surface = bakeSurface('miolo', [looks[id].crumb, looks[id].mid, toast === 'tostado'], crumbSize)
    return new MeshStandardMaterial({ map: surface.map, bumpMap: surface.bump, bumpScale: 3, roughnessMap: surface.rough, roughness: 1 })
  })

  return (
    <group scale={isPressed(variant) ? [PRESSED.wide, PRESSED.bottom, PRESSED.wide] : 1}>
      <mesh geometry={crust} material={crustMaterial(id, detail, 'bottom')} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={crumb} material={crumbMaterial} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}
