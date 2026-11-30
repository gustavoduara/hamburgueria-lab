import { WORDMARK_STROKE, mark, markColors as c, wordmark, wordmarkSeed } from './logoPaths'

// Desenha a logo num canvas 2D (placa da parede, papel do embrulho, rótulo das bisnagas).

export function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 120, size / 120)
  ctx.fillStyle = c.badge
  ctx.beginPath()
  ctx.arc(mark.badge.cx, mark.badge.cy, mark.badge.r, 0, Math.PI * 2)
  ctx.fill()

  const bun = ctx.createLinearGradient(0, 28, 0, 96)
  bun.addColorStop(0, c.bunLight)
  bun.addColorStop(1, c.bunDark)
  ctx.lineCap = 'round'
  ctx.lineWidth = mark.bunStroke
  ctx.strokeStyle = bun
  ctx.stroke(new Path2D(mark.bunBottom))
  ctx.stroke(new Path2D(mark.bunTop))
  ctx.globalAlpha = 0.85
  ctx.lineWidth = 3.4
  ctx.strokeStyle = c.shine
  ctx.stroke(new Path2D(mark.shine))
  ctx.globalAlpha = 1

  ctx.fillStyle = c.seed
  for (const seed of mark.seeds) {
    ctx.save()
    ctx.translate(seed.x, seed.y)
    ctx.rotate((seed.r * Math.PI) / 180)
    ctx.beginPath()
    ctx.ellipse(0, 0, mark.seedRx, mark.seedRy, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = c.cheese
  ctx.fill(new Path2D(mark.cheese))
  ctx.fillStyle = c.patty
  ctx.fill(new Path2D(mark.patty))
  ctx.strokeStyle = c.grill
  ctx.lineWidth = 2.6
  for (const d of mark.grill) ctx.stroke(new Path2D(d))
  ctx.restore()
}

// Nome "empilha" em traço único. "height" é a altura total do desenho.
export function drawWordmark(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, color: string) {
  const scale = height / 96
  ctx.save()
  ctx.translate(x, y + 4 * scale)
  ctx.scale(scale, scale)
  ctx.strokeStyle = color
  ctx.fillStyle = color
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
