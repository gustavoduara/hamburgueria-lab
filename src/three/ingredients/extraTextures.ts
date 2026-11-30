import { seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'

// Fatia de bacon: faixas de carne e gordura ao longo do comprimento e pontos tostados.
export const baconTexture = () =>
  makeTexture('bacon', 512, 128, (ctx, w, h) => {
    const rand = seededRandom(41)
    const bands: [number, string][] = [
      [0, '#f1c7a5'],
      [0.14, '#a8352a'],
      [0.42, '#f3d0b2'],
      [0.52, '#9b2f25'],
      [0.84, '#efc19f'],
      [1, '#efc19f'],
    ]
    for (let i = 0; i < bands.length - 1; i++) {
      const [from, color] = bands[i]
      const [to] = bands[i + 1]
      ctx.fillStyle = color
      ctx.fillRect(0, from * h, w, (to - from) * h + 1)
    }
    // as faixas ondulam um pouco ao longo da fatia
    for (let x = 0; x < w; x += 2) {
      const shift = Math.sin(x * 0.03) * 5 + Math.sin(x * 0.11) * 2
      ctx.drawImage(ctx.canvas, x, 0, 2, h, x, shift, 2, h)
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '90, 30, 15' : '255, 235, 210'}, ${0.08 + rand() * 0.2})`
      ctx.beginPath()
      ctx.arc(rand() * w, rand() * h, 1 + rand() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let i = 0; i < 26; i++) {
      const x = rand() * w
      const y = rand() * h
      const r = 6 + rand() * 18
      const crisp = ctx.createRadialGradient(x, y, 0, x, y, r)
      crisp.addColorStop(0, 'rgba(110, 45, 15, 0.55)')
      crisp.addColorStop(1, 'rgba(110, 45, 15, 0)')
      ctx.fillStyle = crisp
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })

// Empanado dourado das onion rings, com farelo claro e escuro.
export const breadingTexture = () =>
  makeTexture(
    'empanado',
    256,
    256,
    (ctx, w, h) => {
      const rand = seededRandom(52)
      ctx.fillStyle = '#d58f2c'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = rand() > 0.45 ? `rgba(248, 205, 120, ${0.3 + rand() * 0.5})` : `rgba(150, 82, 24, ${0.25 + rand() * 0.4})`
        ctx.beginPath()
        ctx.ellipse(rand() * w, rand() * h, 0.8 + rand() * 2.6, 0.6 + rand() * 1.8, rand() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    { repeat: [3, 1] },
  )

// Rodela de jalapeño: casca verde, polpa clara, membrana e sementes no meio.
export const jalapenoTexture = () =>
  makeTexture('jalapeno', 256, 256, (ctx, w, h) => {
    const rand = seededRandom(61)
    const cx = w / 2
    const cy = h / 2
    const R = w / 2
    ctx.fillStyle = '#2c6219'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#9fc35a'
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.82, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e8edc8'
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 10; i++) {
      const a = rand() * Math.PI * 2
      const r = rand() * R * 0.38
      ctx.fillStyle = '#f6eab8'
      ctx.strokeStyle = 'rgba(150, 140, 80, 0.6)'
      ctx.beginPath()
      ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9, 6, a, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  })
