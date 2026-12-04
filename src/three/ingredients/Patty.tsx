import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import type { Doneness, MeatId } from '../../data/ingredients'
import { LAYER_HEIGHT } from '../../burger/layers'
import { hashString } from '../../lib/random'
import { makeNoise2D, makeWobble, revolve, type Displace, type Profile } from '../geometry'
import { makeNoise3D, smoothstep } from '../procedural'
import { useDetail } from '../quality'
import { cookMaterial } from './cookMaterial'
import { MEAT_SHINE, grillMarksTexture } from './meatTextures'
import { bakeSurface } from '../surfaces/bake'

export const PATTY_H = LAYER_HEIGHT.patty

// Controle opcional para a chapa animar o cozimento quadro a quadro.
export type PattyControl = {
  cookTop: number
  cookBottom: number
  cookSide: number
  marksTop: number
  marksBottom: number
}

const raw: Record<MeatId, string> = {
  blend: '#b4473d',
  costela: '#a6433a',
  vegetal: '#a64c40',
  frango: '#ead4a0',
}

// O ponto escurece ou avermelha a carne por cima da textura.
const tint: Record<Doneness, string> = { mal: '#ffd8cc', ponto: '#ffffff', bem: '#b2a296' }

const hasMarks = (type: MeatId) => type !== 'frango'

// Lateral: das bordas arredondadas de baixo até as de cima.
const sideProfile: Profile = (t) => {
  if (t < 0.3) {
    const a = (t / 0.3) * (Math.PI / 2)
    return [0.96 + 0.09 * Math.sin(a), 0.012 + 0.088 * (1 - Math.cos(a))]
  }
  if (t < 0.65) {
    const k = (t - 0.3) / 0.35
    return [1.05 + 0.012 * Math.sin(k * Math.PI), 0.1 + k * 0.14]
  }
  const a = ((t - 0.65) / 0.35) * (Math.PI / 2)
  return [0.95 + 0.1 * Math.cos(a), 0.24 + (PATTY_H - 0.245) * Math.sin(a)]
}

// Faces de cima e de baixo, onde aparecem as marcas da grelha. A de baixo vai do centro
// para a borda (virada para baixo) e a de cima da borda para o centro (virada para cima).
const bottomProfile: Profile = (t) => [t * 0.96, 0.012]
const topProfile: Profile = (t) => [(1 - t) * 0.95, PATTY_H - 0.005 + 0.012 * (1 - (1 - t) ** 2)]

// Relevo da carne: borda irregular, calombos e farelo. Usado pela malha e pelo queijo.
function shapeOf(type: MeatId) {
  const seed = hashString(`carne-${type}`)
  const crispy = type === 'frango'
  return {
    crispy,
    ragged: makeWobble(seed, [
      [3, 0.022],
      [5, 0.018],
      [8, 0.013],
      [13, 0.011],
      [21, 0.008],
      [34, 0.006],
      [55, 0.004],
    ]),
    raggedAmp: crispy ? 1.7 : 1,
    noise: makeNoise2D(seed),
    lumpAmp: crispy ? 0.05 : 0.032,
    crumble: makeNoise3D(seed + 3),
    crumbleAmp: crispy ? 0.07 : 0.05,
    stretch: (crispy ? [1.06, 0.95] : [1, 1]) as [number, number],
  }
}

// A carne vista de fora, com o mesmo relevo da malha: o queijo derrete por cima assentando
// nos calombos e dobra rente à lateral, em vez de atravessar ou flutuar.
export function pattySurface(type: MeatId) {
  const s = shapeOf(type)
  const [sx, sz] = s.stretch
  return {
    // quanto a borda avança em cada ângulo (1 = perfil sem deformação)
    rim: (psi: number) => (1 + s.ragged(psi) * s.raggedAmp) / Math.hypot(Math.sin(psi) / sx, Math.cos(psi) / sz),
    lump: (x: number, z: number) => (s.noise(x * 2.8 + 10, z * 2.8 + 10) - 0.5) * s.lumpAmp,
    crumble: (x: number, y: number, z: number) => s.crumble(x * 6, y * 6, z * 6, 3) * s.crumbleAmp,
  }
}

function displaceFor(type: MeatId): Displace {
  const { ragged, raggedAmp, noise, lumpAmp, crumble, crumbleAmp, stretch } = shapeOf(type)
  const [sx, sz] = stretch
  return (p, phi) => {
    const k = 1 + ragged(phi) * raggedAmp
    p.x *= k * sx
    p.z *= k * sz
    const lump = noise(p.x * 2.8 + 10, p.z * 2.8 + 10) - 0.5
    p.y += lump * lumpAmp * (p.y > PATTY_H / 2 ? 1 : -0.5)
    // Relevo de carne moída: calombos em 3D, para fora na borda e para cima/baixo nas faces.
    // Depende só da posição, então a lateral e as faces continuam coladas na emenda.
    const r = Math.hypot(p.x, p.z) || 1
    const edge = smoothstep(0.72, 0.98, r)
    const up = p.y > PATTY_H / 2 ? 1 : -1
    let dx = (p.x / r) * edge
    let dy = up * (1 - edge)
    let dz = (p.z / r) * edge
    const len = Math.hypot(dx, dy, dz) || 1
    dx /= len
    dy /= len
    dz /= len
    const amount = crumble(p.x * 6, p.y * 6, p.z * 6, 3) * crumbleAmp + crumble(p.x * 19, p.y * 19, p.z * 19, 2) * 0.018
    p.x += dx * amount
    p.y += dy * amount * 0.7
    p.z += dz * amount
  }
}

const geometries = new Map<string, { side: BufferGeometry; top: BufferGeometry; bottom: BufferGeometry }>()

function pattyGeometry(type: MeatId, segments: number) {
  const key = `${type}-${segments}`
  let parts = geometries.get(key)
  if (!parts) {
    const displace = displaceFor(type)
    // mais voltas e fileiras para o relevo miúdo aparecer na silhueta
    const around = Math.round(segments * 1.8)
    parts = {
      side: revolve(sideProfile, 28, around, displace),
      top: revolve(topProfile, 22, around, displace, 'planar', 1.12),
      bottom: revolve(bottomProfile, 14, around, displace, 'planar', 1.12),
    }
    geometries.set(key, parts)
  }
  return parts
}

function pattyMaterials(type: MeatId, size: number, physical: boolean) {
  const face = bakeSurface('carne-face', [type], size)
  const side = bakeSurface('carne-lado', [type], [size * 2, size / 2])
  const marks = hasMarks(type) ? grillMarksTexture() : undefined
  const juice = physical ? MEAT_SHINE[type] : 0
  const faceMaterial = () =>
    cookMaterial({ map: face.map, bumpMap: face.bump, bumpScale: 5, roughness: 1, roughnessMap: face.rough, raw: raw[type], marks, juice })
  return {
    top: faceMaterial(),
    bottom: faceMaterial(),
    side: cookMaterial({ map: side.map, bumpMap: side.bump, bumpScale: 4, roughness: 1, roughnessMap: side.rough, raw: raw[type], juice: juice * 0.6 }),
  }
}

export function Patty({ variant, control }: { variant: string; control?: PattyControl }) {
  const [type, doneness] = variant.split(':') as [MeatId, Doneness]
  const detail = useDetail()
  const parts = pattyGeometry(type, detail.segments)
  const size = detail.mode === 'leve' ? 256 : 512
  const materials = useMemo(() => pattyMaterials(type, size, detail.physical), [type, size, detail.physical])

  useEffect(
    () => () => {
      materials.top.material.dispose()
      materials.bottom.material.dispose()
      materials.side.material.dispose()
    },
    [materials],
  )

  useLayoutEffect(() => {
    const color = tint[doneness] ?? '#ffffff'
    for (const part of [materials.top, materials.bottom, materials.side]) part.material.color.set(color)
    if (!control) {
      // carne já pronta: cor final e marcas nas duas faces
      for (const part of [materials.top, materials.bottom, materials.side]) part.uniforms.uCook.value = 1
      materials.top.uniforms.uMarks.value = hasMarks(type) ? 1 : 0
      materials.bottom.uniforms.uMarks.value = hasMarks(type) ? 1 : 0
    }
  }, [materials, doneness, control, type])

  useFrame(() => {
    if (!control) return
    materials.top.uniforms.uCook.value = control.cookTop
    materials.bottom.uniforms.uCook.value = control.cookBottom
    materials.side.uniforms.uCook.value = control.cookSide
    materials.top.uniforms.uMarks.value = hasMarks(type) ? control.marksTop : 0
    materials.bottom.uniforms.uMarks.value = hasMarks(type) ? control.marksBottom : 0
  })

  return (
    <group>
      <mesh geometry={parts.side} material={materials.side.material} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={parts.top} material={materials.top.material} castShadow={detail.shadows} receiveShadow={detail.shadows} dispose={null} />
      <mesh geometry={parts.bottom} material={materials.bottom.material} receiveShadow={detail.shadows} dispose={null} />
    </group>
  )
}
