import type { MeatId } from '../../data/ingredients'
import { seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'
import { fbm, mix, mixRgb, rgb, smoothstep, worleyGrid, type Surface } from '../procedural'
import type { SurfaceFn } from '../surfaces/fill'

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

// Quanto do mundo a textura da face cobre (o disco, de lado a lado, com folga).
const FACE_SPAN = 2.24

// Um ponto da superfície da carne. "cellsX" e "cellsY" dizem quantos grãos cabem na textura;
// "span" é quanto do mundo ela cobre na largura e na altura, para o ruído ter o mesmo tamanho
// na face e na lateral (uma faixa comprida e baixa).
function meatPoint(type: MeatId, u: number, v: number, cellsX: number, cellsY: number, seed: number, span: [number, number] = [FACE_SPAN, FACE_SPAN]): Surface {
  const look = meatLooks[type]
  const crust = rgb(look.crust)
  const deep = rgb(look.deep)
  const light = rgb(look.light)
  const crevice = rgb(look.crevice)
  const speck = rgb(look.speck)
  const breaded = type === 'frango'

  // Grãos: cada célula é um pedacinho de carne (ou farinha panko, no frango). O ruído entorta
  // as células antes, para ninguém ver um mosaico de polígonos.
  const k = span[0] / FACE_SPAN
  const sv = v * (span[1] / span[0])
  const f = (base: number) => Math.max(1, Math.round(base * k))
  const wu = u + ((fbm(u, sv, f(4), 3, seed + 31) - 0.5) * 0.09) / k
  const wv = v + (fbm(u, sv, f(4), 3, seed + 37) - 0.5) * Math.min(0.25, (0.09 * span[0]) / k / span[1])
  const grain = worleyGrid(wu * cellsX, wv * cellsY, cellsX, cellsY, seed)
  const smallX = Math.round(cellsX * 2.3)
  const smallY = Math.round(cellsY * 2.3)
  const small = worleyGrid(wu * smallX, wv * smallY, smallX, smallY, seed + 5)
  const gap = smoothstep(0.0, breaded ? 0.1 : 0.07, grain.f2 - grain.f1) // 0 na fresta, 1 no grão
  const gapSmall = smoothstep(0.0, 0.09, small.f2 - small.f1)
  const lumps = fbm(u, sv, f(10), 4, seed + 41) // calombos médios
  const big = fbm(u, sv, f(3), 4, seed + 11) // manchas grandes de selagem
  const char = smoothstep(0.62, 0.86, fbm(u, sv, f(6), 3, seed + 21)) * look.char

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
export function meatFaceField(type: MeatId): SurfaceFn {
  const cells = Math.round(48 * meatLooks[type].crumb)
  return (u, v) => meatPoint(type, u, v, cells, cells, 301)
}

// Lateral: a textura dá a volta na carne, então tem muitos grãos na largura e poucos na altura.
export function meatSideField(type: MeatId): SurfaceFn {
  const around = Math.round(140 * meatLooks[type].crumb)
  const tall = Math.max(4, Math.round(9 * meatLooks[type].crumb))
  const seared = rgb('#1d0d06')
  return (u, v) => {
    const p = meatPoint(type, u, v, around, tall, 517, [6.6, 0.43])
    // perto das faces a lateral é mais tostada (o lado que encostou na chapa)
    const sear = Math.max(smoothstep(0.25, 0.0, v), smoothstep(0.75, 1, v))
    return { ...p, color: mixRgb(p.color, seared, sear * 0.55) }
  }
}

export const MEAT_SHINE: Record<MeatId, number> = { blend: 0.35, costela: 0.45, vegetal: 0.2, frango: 0.05 }
