import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// Texturas desenhadas por código num canvas 2D. Ficam guardadas para não
// serem redesenhadas a cada vez que um ingrediente aparece.
const cache = new Map<string, CanvasTexture>()

type Options = {
  repeat?: [number, number]
  color?: boolean // false para mapas de relevo/rugosidade, que não levam correção de cor
}

export function makeTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  { repeat, color = true }: Options = {},
) {
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  draw(ctx, width, height)
  const texture = new CanvasTexture(canvas)
  if (color) texture.colorSpace = SRGBColorSpace
  if (repeat) {
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.repeat.set(repeat[0], repeat[1])
  }
  texture.anisotropy = 4
  cache.set(key, texture)
  return texture
}

// Variação de cor em hexadecimal, para manchas e veios.
export function shade(hex: string, amount: number) {
  const value = parseInt(hex.slice(1), 16)
  const channel = (shift: number) => {
    const c = (value >> shift) & 255
    const next = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)
    return Math.round(Math.min(255, Math.max(0, next)))
  }
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`
}
