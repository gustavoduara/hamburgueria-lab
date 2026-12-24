import { house } from '../house'
import { WORDMARK_STROKE, wordmark, wordmarkSeed } from './logoPaths'
import { BUN_FROM, BUN_TO, MARK_SIZE, markOf } from './marks'

// Desenha a logo num canvas 2D (placa da parede, papel do embrulho, rótulo das bisnagas).

const mark = markOf(house.brand)

export function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / MARK_SIZE, size / MARK_SIZE)
  const bun = ctx.createLinearGradient(0, BUN_FROM, 0, BUN_TO)
  bun.addColorStop(0, mark.bun[0])
  bun.addColorStop(1, mark.bun[1])
  ctx.lineCap = 'round'
  const alpha = ctx.globalAlpha
  for (const shape of mark.shapes) {
    const path = new Path2D(shape.d)
    ctx.globalAlpha = alpha * (shape.opacity ?? 1)
    if (shape.width) {
      ctx.lineWidth = shape.width
      ctx.strokeStyle = shape.bun ? bun : shape.stroke!
      ctx.stroke(path)
    } else {
      ctx.fillStyle = shape.bun ? bun : shape.fill!
      ctx.fill(path)
    }
  }
  ctx.restore()
}

// Nome da casa. "height" é a altura total do desenho; um nome comprido encolhe para caber
// em "maxWidth".
export function drawWordmark(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, color: string, maxWidth = Infinity) {
  ctx.save()
  ctx.fillStyle = color
  if (house.brand.kind === 'texto') {
    const font = (size: number) => `800 ${size}px "Bricolage Grotesque Variable", system-ui, sans-serif`
    ctx.font = font(height * 0.78)
    const width = ctx.measureText(house.brand.text).width
    if (width > maxWidth) ctx.font = font((height * 0.78 * maxWidth) / width)
    ctx.textBaseline = 'middle'
    ctx.fillText(house.brand.text, x, y + height / 2)
    ctx.restore()
    return
  }
  const scale = Math.min(height, maxWidth / WORDMARK_RATIO) / 96
  ctx.translate(x, y + (height - 96 * scale) / 2 + 4 * scale)
  ctx.scale(scale, scale)
  ctx.strokeStyle = color
  ctx.lineWidth = WORDMARK_STROKE
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(wordmark))
  ctx.translate(wordmarkSeed.cx, wordmarkSeed.cy)
  ctx.rotate((wordmarkSeed.rotate * Math.PI) / 180)
  ctx.beginPath()
  ctx.ellipse(0, 0, wordmarkSeed.rx, wordmarkSeed.ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export const WORDMARK_RATIO = 356 / 96
