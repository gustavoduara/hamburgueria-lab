import type { MeatId } from '../../data/ingredients'
import { hashString, seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'

type Palette = { base: string; dark: string; light: string; speck: string; specks: number }

// Cores do ponto médio. O ponto escolhido escurece ou avermelha por cima (cor do material).
const palettes: Record<MeatId, Palette> = {
  blend: { base: '#4a2616', dark: '#230e06', light: '#6f3b22', speck: '#b98a6a', specks: 200 },
  costela: { base: '#3f1f12', dark: '#1d0b05', light: '#62331d', speck: '#d6ab88', specks: 460 },
  vegetal: { base: '#7b3a2f', dark: '#471d17', light: '#9c5643', speck: '#7fae4e', specks: 420 },
  frango: { base: '#cf8c36', dark: '#94551c', light: '#f2c473', speck: '#fbe2a2', specks: 900 },
}

// Superfície da carne moída (ou do empanado, no frango), vista de cima.
export function meatTexture(type: MeatId) {
  return makeTexture(`carne-${type}`, 512, 512, (ctx, w, h) => {
    const p = palettes[type]
    const rand = seededRandom(hashString(type))
    ctx.fillStyle = p.base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 140; i++) {
      const x = rand() * w
      const y = rand() * h
      const r = 14 + rand() * 46
      const blob = ctx.createRadialGradient(x, y, 0, x, y, r)
      blob.addColorStop(0, rand() > 0.5 ? `${p.dark}55` : `${p.light}44`)
      blob.addColorStop(1, `${p.base}00`)
      ctx.fillStyle = blob
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    // grãozinhos da carne moída
    for (let i = 0; i < 5200; i++) {
      const x = rand() * w
      const y = rand() * h
      const rx = 0.8 + rand() * 2.8
      const dark = rand() > 0.4
      ctx.fillStyle = dark ? p.dark : p.light
      ctx.globalAlpha = dark ? 0.2 + rand() * 0.45 : 0.1 + rand() * 0.28
      ctx.beginPath()
      ctx.ellipse(x, y, rx, rx * (0.4 + rand() * 0.6), rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
    // gordura, ervas ou farinha
    for (let i = 0; i < p.specks; i++) {
      ctx.fillStyle = p.speck
      ctx.globalAlpha = 0.35 + rand() * 0.5
      ctx.beginPath()
      ctx.ellipse(rand() * w, rand() * h, 0.6 + rand() * 1.8, 0.5 + rand() * 1.2, rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    // borda mais tostada: a face ocupa o meio da textura (raio de ~0,42 do lado)
    const sear = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.45)
    sear.addColorStop(0, 'rgba(30, 12, 4, 0)')
    sear.addColorStop(1, type === 'frango' ? 'rgba(120, 60, 10, 0.45)' : 'rgba(30, 12, 4, 0.55)')
    ctx.fillStyle = sear
    ctx.fillRect(0, 0, w, h)
  })
}

// Lateral da carne: fibras na vertical e a crosta mais escura perto das faces.
export function meatSideTexture(type: MeatId) {
  return makeTexture(`carne-lado-${type}`, 512, 128, (ctx, w, h) => {
    const p = palettes[type]
    const rand = seededRandom(hashString(`${type}-lado`))
    ctx.fillStyle = p.base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rand() > 0.5 ? p.dark : p.light
      ctx.globalAlpha = 0.15 + rand() * 0.35
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2.5, 2 + rand() * 7)
    }
    for (let i = 0; i < p.specks / 3; i++) {
      ctx.fillStyle = p.speck
      ctx.globalAlpha = 0.4
      ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5)
    }
    ctx.globalAlpha = 1
    const sear = ctx.createLinearGradient(0, 0, 0, h)
    sear.addColorStop(0, 'rgba(25, 10, 4, 0.55)')
    sear.addColorStop(0.22, 'rgba(25, 10, 4, 0)')
    sear.addColorStop(0.78, 'rgba(25, 10, 4, 0)')
    sear.addColorStop(1, 'rgba(25, 10, 4, 0.55)')
    ctx.fillStyle = sear
    ctx.fillRect(0, 0, w, h)
  })
}

// Relevo dos grãos, em tons de cinza.
export const meatBumpTexture = () =>
  makeTexture(
    'carne-relevo',
    256,
    256,
    (ctx, w, h) => {
      const rand = seededRandom(31)
      ctx.fillStyle = '#7a7a7a'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        const v = rand() > 0.5 ? 255 : 0
        ctx.fillStyle = `rgba(${v},${v},${v},${0.1 + rand() * 0.25})`
        ctx.beginPath()
        ctx.arc(rand() * w, rand() * h, 0.7 + rand() * 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    { color: false, repeat: [2, 2] },
  )

// Máscara das marcas da grelha: faixas diagonais com falhas, como chapa de verdade.
export const grillMarksTexture = () =>
  makeTexture(
    'marcas-chapa',
    512,
    512,
    (ctx, w, h) => {
      const rand = seededRandom(57)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, w, h)
      ctx.lineCap = 'round'
      const lines = 5
      for (let i = 0; i < lines; i++) {
        const offset = (i - (lines - 1) / 2) * 92
        const x0 = w / 2 + offset - 220
        const y0 = h / 2 - offset - 220
        const x1 = x0 + 440
        const y1 = y0 + 440
        for (const [width, alpha] of [
          [46, 0.18],
          [32, 0.45],
          [20, 0.95],
        ]) {
          ctx.strokeStyle = `rgba(255,255,255,${alpha})`
          ctx.lineWidth = width
          ctx.beginPath()
          ctx.moveTo(x0, y0)
          ctx.lineTo(x1, y1)
          ctx.stroke()
        }
      }
      ctx.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(0,0,0,${0.2 + rand() * 0.6})`
        ctx.beginPath()
        ctx.arc(rand() * w, rand() * h, 2 + rand() * 7, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    },
    { color: false },
  )
