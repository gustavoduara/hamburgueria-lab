import { drawMark, drawWordmark } from '../../brand/drawLogo'
import { seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Tábuas de madeira com veios ondulados, emendas e nós.
function drawPlanks(ctx: CanvasRenderingContext2D, w: number, h: number, tones: string[], seed: number) {
  const rand = seededRandom(seed)
  const plank = w / tones.length
  tones.forEach((tone, i) => {
    const x0 = i * plank
    ctx.fillStyle = tone
    ctx.fillRect(x0, 0, plank, h)
    const sheen = ctx.createLinearGradient(x0, 0, x0 + plank, 0)
    sheen.addColorStop(0, 'rgba(255,255,255,0.07)')
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)')
    sheen.addColorStop(1, 'rgba(0,0,0,0.1)')
    ctx.fillStyle = sheen
    ctx.fillRect(x0, 0, plank, h)
    for (let k = 0; k < 24; k++) {
      ctx.strokeStyle = `rgba(80, 45, 20, ${0.05 + rand() * 0.14})`
      ctx.lineWidth = 0.6 + rand() * 1.8
      const gx = x0 + 4 + rand() * (plank - 8)
      const freq = 0.008 + rand() * 0.02
      const amp = 1 + rand() * 3.5
      const phase = rand() * 6
      ctx.beginPath()
      for (let y = 0; y <= h; y += 8) {
        const x = gx + Math.sin(y * freq + phase) * amp
        if (y === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    if (rand() > 0.5) {
      const kx = x0 + plank * (0.3 + rand() * 0.4)
      const ky = rand() * h
      ctx.fillStyle = 'rgba(70, 38, 16, 0.45)'
      ctx.beginPath()
      ctx.ellipse(kx, ky, 4 + rand() * 4, 9 + rand() * 6, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(45, 25, 12, 0.55)'
    ctx.fillRect(x0, 0, 2.5, h)
    ctx.fillRect(x0, rand() * h, plank, 2)
  })
}

export const counterTexture = () =>
  makeTexture('bancada', 512, 512, (ctx, w, h) => drawPlanks(ctx, w, h, ['#b8814b', '#a9733f', '#c08a52', '#ae7944', '#b5824d'], 7), {
    repeat: [6, 1.5],
  })

export const boardTexture = () =>
  makeTexture('tabua', 512, 512, (ctx, w, h) => drawPlanks(ctx, w, h, ['#d9a66b', '#cf9a5e', '#ddb077', '#d29f63'], 21))

// Azulejos de metrô, assentados em fileiras desencontradas.
export const tileTexture = () =>
  makeTexture(
    'azulejos',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#cdbfa9'
      ctx.fillRect(0, 0, w, h)
      const cols = 4
      const rows = 8
      const tw = w / cols
      const th = h / rows
      const gap = 6
      for (let r = 0; r < rows; r++) {
        const offset = r % 2 ? tw / 2 : 0
        for (let c = -1; c <= cols; c++) {
          const wrapped = ((c % cols) + cols) % cols
          const rand = seededRandom(r * 17 + wrapped * 5 + 3)
          const tone = 244 - rand() * 12
          const x = c * tw + offset + gap / 2
          const y = r * th + gap / 2
          const tile = ctx.createLinearGradient(0, y, 0, y + th - gap)
          tile.addColorStop(0, `rgb(${tone + 6}, ${tone}, ${tone - 14})`)
          tile.addColorStop(1, `rgb(${tone - 10}, ${tone - 16}, ${tone - 30})`)
          ctx.fillStyle = tile
          roundRect(ctx, x, y, tw - gap, th - gap, 7)
          ctx.fill()
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(x + 8, y + 3)
          ctx.lineTo(x + tw - gap - 8, y + 3)
          ctx.stroke()
        }
      }
    },
    { repeat: [8, 2.4] },
  )

// Sombra suave perto da bancada, como a parede escurecendo onde a luz chega menos.
export const wallShadeTexture = () =>
  makeTexture('sombra-parede', 4, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(40, 22, 12, 0)')
    g.addColorStop(0.55, 'rgba(40, 22, 12, 0.1)')
    g.addColorStop(1, 'rgba(40, 22, 12, 0.55)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })

// Placa da casa na parede, com a logo desenhada por código.
export const signTexture = () =>
  makeTexture('placa', 1024, 320, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#2a1d17'
    roundRect(ctx, 6, 6, w - 12, h - 12, 56)
    ctx.fill()
    ctx.strokeStyle = '#ffbe2e'
    ctx.lineWidth = 9
    roundRect(ctx, 26, 26, w - 52, h - 52, 40)
    ctx.stroke()
    drawMark(ctx, 62, 50, 220)
    drawWordmark(ctx, 318, 78, 160, '#fbf3e4')
  })

// Sombra redonda e macia, usada debaixo da tábua.
export const blobTexture = () =>
  makeTexture('sombra-redonda', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(30, 16, 8, 0.55)')
    g.addColorStop(0.6, 'rgba(30, 16, 8, 0.22)')
    g.addColorStop(1, 'rgba(30, 16, 8, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
