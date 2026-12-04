import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
} from 'three'
import { drawMark } from '../../brand/drawLogo'
import type { SauceId } from '../../data/ingredients'
import { hashString, seededRandom } from '../../lib/random'
import { useActivity } from '../activity'
import { smoothstep } from '../procedural'
import { useDetail, type Detail } from '../quality'
import { makeTexture } from '../textures'
import { clamp, easeInOutCubic, easeOutCubic, now } from '../time'

// Roteiro da bisnaga, em segundos: entra e vira, desenha o zigue-zague e vai embora.
export const ENTER = 0.5
export const POUR = 1.5
export const LEAVE = 0.45
export const SAUCE_TOTAL = ENTER + POUR + LEAVE

// "rough": o ketchup e o barbecue são lisos e espelhados; as maioneses, cremosas e mais foscas.
type Look = { sauce: string; body: string; cap: string; label: string; rough: number }

const looks: Record<SauceId, Look> = {
  ketchup: { sauce: '#b8140d', body: '#c61d16', cap: '#c61d16', label: 'KETCHUP', rough: 0.1 },
  mostarda: { sauce: '#f0b30f', body: '#f2b81a', cap: '#f2b81a', label: 'MOSTARDA', rough: 0.16 },
  maionese: { sauce: '#f5ecd2', body: '#f6f1e4', cap: '#ffbe2e', label: 'MAIONESE', rough: 0.24 },
  barbecue: { sauce: '#4c1a0d', body: '#4e1f12', cap: '#1f1512', label: 'BARBECUE', rough: 0.1 },
  verde: { sauce: '#86b445', body: '#7aa83a', cap: '#f6f1e4', label: 'MAIONESE VERDE', rough: 0.24 },
}

// Zigue-zague por cima do lanche, estreitando nas pontas para não sair do pão.
function zigzag(seed: number) {
  const points: Vector3[] = []
  const passes = 9
  for (let i = 0; i < passes; i++) {
    const s = i / (passes - 1)
    const x = -0.8 + 1.6 * s
    const narrow = 1 - 0.4 * Math.abs(2 * s - 1)
    const z = (i % 2 ? 0.55 : -0.55) * narrow
    points.push(new Vector3(x, 0.014 + 0.02 * (1 - x * x - z * z), z))
  }
  const angle = ((seed % 360) * Math.PI) / 180
  points.forEach((p) => p.applyAxisAngle(new Vector3(0, 1, 0), angle))
  return new CatmullRomCurve3(points, false, 'centripetal')
}

// Fio de molho: achatado (espalha um pouco ao cair), mais grosso onde a mão desacelera
// (nas voltas do zigue-zague), com a espessura variando à toa e as pontas arredondadas.
// Os anéis seguem a ordem do caminho, então dá para ir mostrando o fio enquanto a bisnaga passa.
function beadGeometry(curve: CatmullRomCurve3, seed: number, rings: number, around: number) {
  const points = curve.getSpacedPoints(rings - 1)
  const tangents = points.map((_, i) => curve.getTangentAt(i / (rings - 1)))
  const positions = new Float32Array(rings * around * 3)
  const up = new Vector3(0, 1, 0)
  const side = new Vector3()
  const lift = new Vector3()
  const p = new Vector3()
  const rand = seededRandom(seed)
  const phase = [rand() * 6, rand() * 6]
  for (let i = 0; i < rings; i++) {
    const s = i / (rings - 1)
    side.crossVectors(tangents[i], up).normalize()
    lift.crossVectors(side, tangents[i]).normalize()
    const bend = smoothstep(0.05, 0.6, tangents[Math.max(0, i - 2)].distanceTo(tangents[Math.min(rings - 1, i + 2)]))
    const end = Math.min(s, 1 - s)
    const cap = end < 0.025 ? Math.sqrt(Math.max(0, 1 - (1 - end / 0.025) ** 2)) : 1
    const r = 0.031 * (1 + 0.2 * Math.sin(s * 37 + phase[0]) + 0.1 * Math.sin(s * 91 + phase[1]) + 0.3 * bend) * cap
    for (let j = 0; j < around; j++) {
      const theta = (j / around) * Math.PI * 2
      const rise = Math.sin(theta)
      // por baixo quase reto, apoiado; por cima, a cúpula do fio
      p.copy(points[i])
        .addScaledVector(side, r * 1.45 * Math.cos(theta))
        .addScaledVector(lift, r * (rise >= 0 ? 0.62 : 0.2) * rise)
      positions.set([p.x, p.y, p.z], (i * around + j) * 3)
    }
  }
  const indices: number[] = []
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * around + j
      const b = i * around + ((j + 1) % around)
      indices.push(a, a + around, b, b, a + around, b + around)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Filete que cai do bico até o fio enquanto a bisnaga aperta.
const streamGeometry = new CylinderGeometry(1, 1, 1, 8, 1, true)

const materials = new Map<string, MeshStandardMaterial>()
function sauceMaterial(id: SauceId, detail: Detail) {
  const key = `${id}-${detail.physical}`
  let material = materials.get(key)
  if (!material) {
    const { sauce: color, rough } = looks[id]
    material = detail.physical
      ? new MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.05 })
      : new MeshStandardMaterial({ color, roughness: rough + 0.04 })
    materials.set(key, material)
  }
  return material
}

// Rótulo que dá a volta na bisnaga: logo da casa e o nome do molho.
function labelTexture(id: SauceId) {
  const look = looks[id]
  return makeTexture(`rotulo-${id}`, 512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#fff4dc'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = look.body === '#f6f1e4' ? '#c4321a' : look.body
    ctx.fillRect(0, 0, w, 16)
    ctx.fillRect(0, h - 16, w, 16)
    drawMark(ctx, 26, 30, 100)
    ctx.fillStyle = '#2a1d17'
    ctx.font = `800 ${look.label.length > 10 ? 40 : 52}px "Bricolage Grotesque Variable", system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    ctx.fillText(look.label, 146, h / 2 + 2)
  })
}

// Bisnaga em pé, com o bico para cima. A ponta do bico fica em y = 1,46.
const bodyGeometry = new LatheGeometry(
  [
    [0.0001, 0],
    [0.27, 0],
    [0.31, 0.04],
    [0.33, 0.12],
    [0.34, 0.8],
    [0.31, 0.93],
    [0.2, 1.02],
    [0.13, 1.06],
  ].map(([x, y]) => new Vector2(x, y)),
  28,
)
const capGeometry = new LatheGeometry(
  [
    [0.0001, 1.04],
    [0.15, 1.04],
    [0.15, 1.16],
    [0.1, 1.2],
    [0.05, 1.38],
    [0.022, 1.46],
    [0.0001, 1.465],
  ].map(([x, y]) => new Vector2(x, y)),
  20,
)
const labelGeometry = new CylinderGeometry(0.345, 0.345, 0.46, 28, 1, true)
export const BOTTLE_TIP = 1.46

type Props = { variant: string; id: string; pourAt: number | null }

export function Sauce({ variant, id, pourAt }: Props) {
  const sauce = (variant in looks ? variant : 'ketchup') as SauceId
  const detail = useDetail()
  const activity = useActivity()
  const bottle = useRef<Group>(null)
  const body = useRef<Group>(null)
  const stream = useRef<Mesh>(null)
  const seed = hashString(id)
  const curve = useMemo(() => zigzag(seed), [seed])
  const [rings, around] = detail.physical ? [220, 14] : [130, 8]
  const tube = useMemo(() => beadGeometry(curve, seed, rings, around), [curve, seed, rings, around])
  const look = looks[sauce]
  const bottleMaterials = useMemo(
    () => ({
      body: new MeshPhysicalMaterial({ color: look.body, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
      cap: new MeshStandardMaterial({ color: look.cap, roughness: 0.4 }),
      label: new MeshStandardMaterial({ map: labelTexture(sauce), roughness: 0.5 }),
    }),
    [look, sauce],
  )
  useEffect(
    () => () => {
      tube.dispose()
      Object.values(bottleMaterials).forEach((material) => material.dispose())
    },
    [tube, bottleMaterials],
  )

  const tip = useMemo(() => new Vector3(), [])
  const total = tube.index?.count ?? 0

  useFrame(() => {
    const t = pourAt === null ? Infinity : now() - pourAt
    const progress = clamp((t - ENTER) / POUR)
    // o fio aparece até onde o bico já passou (múltiplo de 3: um triângulo inteiro)
    tube.setDrawRange(0, Math.floor((total * progress) / 3) * 3)
    const node = bottle.current
    const thread = stream.current
    if (!node) return
    const active = t >= 0 && t < SAUCE_TOTAL
    node.visible = active
    if (thread) thread.visible = false
    if (!active) return
    activity.wake(0.3)

    curve.getPointAt(Math.min(1, Math.max(0, progress)), tip)
    let height = 0.3
    let flip = 1
    let drift = 0
    if (t < ENTER) {
      const k = easeOutCubic(t / ENTER)
      height = 0.3 + (1 - k) * 2.6
      flip = k
      curve.getPointAt(0, tip)
    } else if (t > ENTER + POUR) {
      const k = easeInOutCubic((t - ENTER - POUR) / LEAVE)
      height = 0.3 + k * 2.8
      flip = 1 - k
      drift = k * 1.2
      curve.getPointAt(1, tip)
    }
    // Gira em volta da base; a conta põe a ponta do bico exatamente acima do fio.
    const angle = flip * Math.PI
    node.rotation.set(0, 0, angle)
    node.position.set(
      tip.x + drift + BOTTLE_TIP * Math.sin(angle),
      tip.y + height - BOTTLE_TIP * Math.cos(angle),
      tip.z,
    )
    // apertando a bisnaga enquanto o molho sai, e o filete ligando o bico ao fio
    const pouring = t > ENTER && t < ENTER + POUR
    const squeeze = pouring ? 0.06 * (0.5 + 0.5 * Math.sin((t - ENTER) * 18)) : 0
    body.current?.scale.set(1 - squeeze, 1, 1 - squeeze)
    if (thread && pouring) {
      thread.visible = true
      thread.position.set(tip.x, tip.y + height / 2, tip.z)
      thread.scale.set(0.012 + squeeze * 0.06, height, 0.012 + squeeze * 0.06)
    }
  })

  return (
    <group>
      <mesh geometry={tube} material={sauceMaterial(sauce, detail)} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh ref={stream} geometry={streamGeometry} material={sauceMaterial(sauce, detail)} visible={false} dispose={null} />
      <group ref={bottle} visible={false}>
        <group ref={body}>
          <mesh geometry={bodyGeometry} material={bottleMaterials.body} castShadow={detail.shadows} dispose={null} />
          <mesh geometry={labelGeometry} material={bottleMaterials.label} position-y={0.48} dispose={null} />
        </group>
        <mesh geometry={capGeometry} material={bottleMaterials.cap} dispose={null} />
      </group>
    </group>
  )
}
