import type { MeatId } from '../../data/ingredients'
import { hashString, seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'
import { fbm, mix, mixRgb, rgb, smoothstep, surfaceTextures, worleyGrid, type Surface } from '../procedural'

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

// ----- superfície realista, pixel a pixel -----

type MeatLook = {
  crust: string // tom principal da crosta selada
  deep: string // crosta mais escura
  light: string // grãos mais claros
  crevice: string // fundo das frestas entre os grãos
  speck: string // gordura (ou erva, no vegetal)
  speckShare: number
  char: number // quanto de tostado escuro aparece
  crumb: number // tamanho dos grãos (mais células = grãos menores)
}

const meatLooks: Record<MeatId, MeatLook> = {
  blend: { crust: '#5a2f1b', deep: '#2e160b', light: '#7d4428', crevice: '#1a0c06', speck: '#d9b48f', speckShare: 0.07, char: 0.5, crumb: 1 },
  costela: { crust: '#4f2716', deep: '#26110a', light: '#704026', crevice: '#140805', speck: '#e3c09b', speckShare: 0.11, char: 0.55, crumb: 0.9 },
  vegetal: { crust: '#6b2f26', deep: '#3d1712', light: '#8f4a37', crevice: '#1f0b08', speck: '#6f9a3c', speckShare: 0.08, char: 0.35, crumb: 1.15 },
  frango: { crust: '#c98634', deep: '#9a5a1f', light: '#ecb865', crevice: '#6b3a12', speck: '#f7d996', speckShare: 0.18, char: 0.15, crumb: 1.5 },
}

// Um ponto da superfície da carne. "cellsX" e "cellsY" dizem quantos grãos cabem na textura.
function meatPoint(type: MeatId, u: number, v: number, cellsX: number, cellsY: number, seed: number): Surface {
  const look = meatLooks[type]
  const crust = rgb(look.crust)
  const deep = rgb(look.deep)
  const light = rgb(look.light)
  const crevice = rgb(look.crevice)
  const speck = rgb(look.speck)
  const breaded = type === 'frango'

  // Grãos: cada célula é um pedacinho de carne (ou farinha panko, no frango). O ruído entorta
  // as células antes, para ninguém ver um mosaico de polígonos.
  const wu = u + (fbm(u, v, 4, 3, seed + 31) - 0.5) * 0.09
  const wv = v + (fbm(u, v, 4, 3, seed + 37) - 0.5) * 0.09
  const grain = worleyGrid(wu * cellsX, wv * cellsY, cellsX, cellsY, seed)
  const smallX = Math.round(cellsX * 2.3)
  const smallY = Math.round(cellsY * 2.3)
  const small = worleyGrid(wu * smallX, wv * smallY, smallX, smallY, seed + 5)
  const gap = smoothstep(0.0, breaded ? 0.1 : 0.07, grain.f2 - grain.f1) // 0 na fresta, 1 no grão
  const gapSmall = smoothstep(0.0, 0.09, small.f2 - small.f1)
  const lumps = fbm(u, v, 10, 4, seed + 41) // calombos médios
  const big = fbm(u, v, 3, 4, seed + 11) // manchas grandes de selagem
  const char = smoothstep(0.62, 0.86, fbm(u, v, 6, 3, seed + 21)) * look.char

  const isSpeck = small.id < look.speckShare * 0.6 && gapSmall > 0.5
  const tone = 0.5 + (grain.id - 0.5) * 0.35 + (lumps - 0.5) * 0.9 + (small.id - 0.5) * 0.15
  let color: [number, number, number] = tone < 0.5 ? mixRgb(deep, crust, Math.max(0, tone) / 0.5) : mixRgb(crust, light, Math.min(1, (tone - 0.5) / 0.5))
  color = mixRgb(color, deep, Math.max(0, big - 0.55) * 1.1)
  if (isSpeck) color = mixRgb(color, speck, 0.65)
  color = mixRgb(color, crevice, (1 - gap) * 0.5 + (1 - gapSmall) * 0.18)
  color = mixRgb(color, rgb('#120804'), char * 0.7)

  return {
    color,
    height: 0.5 + (lumps - 0.5) * 0.7 + (1 - Math.min(1, grain.f1)) * 0.16 * gap - (1 - gap) * 0.2 - (1 - gapSmall) * 0.08,
    // gordura derretida brilha; frestas e tostado ficam foscos
    rough: isSpeck ? 0.2 : mix(0.4, 0.72, 1 - gap) + char * 0.18 + (breaded ? 0.15 : 0) - (lumps - 0.5) * 0.1,
  }
}

// Faces de cima e de baixo (textura projetada de cima, o disco ocupa quase toda a imagem).
export function meatFaceSurface(type: MeatId, size: number) {
  const cells = Math.round(48 * meatLooks[type].crumb)
  return surfaceTextures(`carne-face-${type}`, size, (u, v) => meatPoint(type, u, v, cells, cells, 301))
}

// Lateral: a textura dá a volta na carne, então tem muitos grãos na largura e poucos na altura.
export function meatSideSurface(type: MeatId, width: number) {
  const around = Math.round(140 * meatLooks[type].crumb)
  const tall = Math.max(4, Math.round(9 * meatLooks[type].crumb))
  return surfaceTextures(`carne-lado-${type}`, [width, width / 4], (u, v) => {
    const p = meatPoint(type, u, v, around, tall, 517)
    // perto das faces a lateral é mais tostada (o lado que encostou na chapa)
    const sear = Math.max(smoothstep(0.25, 0.0, v), smoothstep(0.75, 1, v))
    return { ...p, color: mixRgb(p.color, rgb('#1d0d06'), sear * 0.55) }
  })
}

export const MEAT_SHINE: Record<MeatId, number> = { blend: 0.35, costela: 0.45, vegetal: 0.2, frango: 0.05 }
