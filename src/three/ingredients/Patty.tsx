import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import type { Doneness, MeatId } from '../../data/ingredients'
import { LAYER_HEIGHT } from '../../burger/layers'
import { hashString } from '../../lib/random'
import { makeNoise2D, makeWobble, revolve, type Displace, type Profile } from '../geometry'
import { useDetail } from '../quality'
import { cookMaterial } from './cookMaterial'
import { grillMarksTexture, meatBumpTexture, meatSideTexture, meatTexture } from './meatTextures'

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

function displaceFor(type: MeatId): Displace {
  const seed = hashString(`carne-${type}`)
  const crispy = type === 'frango'
  const ragged = makeWobble(seed, [
    [3, 0.022],
    [5, 0.018],
    [8, 0.013],
    [13, 0.011],
    [21, 0.008],
    [34, 0.006],
    [55, 0.004],
  ])
  const noise = makeNoise2D(seed)
  const [sx, sz] = crispy ? [1.06, 0.95] : [1, 1]
  return (p, phi) => {
    const k = 1 + ragged(phi) * (crispy ? 1.7 : 1)
    p.x *= k * sx
    p.z *= k * sz
    const lump = noise(p.x * 2.8 + 10, p.z * 2.8 + 10) - 0.5
    p.y += lump * (crispy ? 0.05 : 0.032) * (p.y > PATTY_H / 2 ? 1 : -0.5)
  }
}

const geometries = new Map<string, { side: BufferGeometry; top: BufferGeometry; bottom: BufferGeometry }>()

function pattyGeometry(type: MeatId, segments: number) {
  const key = `${type}-${segments}`
  let parts = geometries.get(key)
  if (!parts) {
    const displace = displaceFor(type)
    parts = {
      side: revolve(sideProfile, 16, segments, displace),
      top: revolve(topProfile, 10, segments, displace, 'planar', 1.12),
      bottom: revolve(bottomProfile, 8, segments, displace, 'planar', 1.12),
    }
    geometries.set(key, parts)
  }
  return parts
}

function pattyMaterials(type: MeatId) {
  const map = meatTexture(type)
  const marks = hasMarks(type) ? grillMarksTexture() : undefined
  const face = () => cookMaterial({ map, bumpMap: meatBumpTexture(), bumpScale: 2.2, roughness: type === 'frango' ? 0.68 : 0.46, raw: raw[type], marks })
  return {
    top: face(),
    bottom: face(),
    side: cookMaterial({ map: meatSideTexture(type), bumpMap: meatBumpTexture(), bumpScale: 1.6, roughness: 0.68, raw: raw[type] }),
  }
}

export function Patty({ variant, control }: { variant: string; control?: PattyControl }) {
  const [type, doneness] = variant.split(':') as [MeatId, Doneness]
  const detail = useDetail()
  const parts = pattyGeometry(type, detail.segments)
  const materials = useMemo(() => pattyMaterials(type), [type])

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
