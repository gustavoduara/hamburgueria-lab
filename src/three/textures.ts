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

// Desfoque de "foto com fundo fora de foco": reduz e amplia o desenho várias vezes.
// O padrão é repetido em volta antes de desfocar, para a textura continuar sem emenda.
export function blurCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, steps: number, tile = true) {
  const pad = tile ? 3 : 1
  let source = document.createElement('canvas')
  source.width = w * pad
  source.height = h * pad
  const sctx = source.getContext('2d')!
  if (tile) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) sctx.drawImage(ctx.canvas, x * w, y * h)
  else sctx.drawImage(ctx.canvas, 0, 0)
  let width = source.width
  let height = source.height
  for (let i = 0; i < steps; i++) {
    const next = document.createElement('canvas')
    width = Math.max(4, Math.round(width / 2))
    height = Math.max(4, Math.round(height / 2))
    next.width = width
    next.height = height
    const nctx = next.getContext('2d')!
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(source, 0, 0, width, height)
    source = next
  }
  ctx.clearRect(0, 0, w, h)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  if (tile) ctx.drawImage(source, width / 3, height / 3, width / 3, height / 3, 0, 0, w, h)
  else ctx.drawImage(source, 0, 0, w, h)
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
