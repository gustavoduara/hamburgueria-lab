import type { Brand } from '../house/types'

// Símbolos das casas, em formas simples. Os mesmos dados viram SVG nas páginas, desenho nas
// texturas do 3D e o ícone da aba do navegador.

export const MARK_SIZE = 120

export type Shape = {
  d: string
  fill?: string
  stroke?: string
  width?: number
  opacity?: number
  bun?: boolean // pinta com a cor de pão assado, clara em cima e escura embaixo
}
export type MarkData = { shapes: Shape[]; bun: [string, string] }

export type MarkColors = {
  badge: string
  bunLight: string
  bunDark: string
  shine: string
  seed: string
  patty: string
  grill: string
  cheese: string
  leaf: string
}

const colors: MarkColors = {
  badge: '#2a1d17',
  bunLight: '#f8bd52',
  bunDark: '#d9801f',
  shine: '#ffe3a1',
  seed: '#fff4dc',
  patty: '#7a4227',
  grill: '#3a1d12',
  cheese: '#ffd23f',
  leaf: '#7fb23c',
}

// De onde até onde vai a cor do pão, de cima para baixo.
export const BUN_FROM = 28
export const BUN_TO = 96

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`

// Semente: elipse em pé girada, escrita como caminho.
function seed(x: number, y: number, degrees: number, rx = 2.3, ry = 3.8) {
  const a = (degrees * Math.PI) / 180
  const dx = -Math.sin(a) * ry
  const dy = Math.cos(a) * ry
  const n = (value: number) => value.toFixed(2)
  return `M${n(x + dx)} ${n(y + dy)} A${rx} ${ry} ${degrees} 1 0 ${n(x - dx)} ${n(y - dy)} A${rx} ${ry} ${degrees} 1 0 ${n(x + dx)} ${n(y + dy)} Z`
}

// Empilha: um "e" minúsculo que também é um hambúrguer. O arco de cima é o pão com gergelim,
// o traço do meio é a carne com queijo escorrendo e o arco de baixo é o pão de baixo.
function empilhaMark(c: MarkColors): Shape[] {
  return [
    { d: circle(60, 60, 57), fill: c.badge },
    { d: 'M30 62 A30 30 0 0 0 79.28 84.98', width: 20, bun: true },
    { d: 'M30 62 A30 30 0 0 1 90 62', width: 20, bun: true },
    { d: 'M36.9 41.6 A34 34 0 0 1 48.4 30', stroke: c.shine, width: 3.4, opacity: 0.85 },
    ...[
      [30.1, 48.1, 20],
      [41.9, 41.9, -35],
      [48.4, 30, 70],
      [62.4, 35.1, 10],
      [76, 32, -50],
      [80.7, 44.6, 35],
      [91.4, 51.8, -15],
    ].map(([x, y, r]) => ({ d: seed(x, y, r), fill: c.seed })),
    {
      d: 'M30 66 H84 V71 Q84 74 80 74 H74 Q71 74 71 77 V79 Q71 82 68 82 Q65 82 65 79 V77 Q65 74 62 74 H46 Q43 74 43 77 V84 Q43 87 40 87 Q37 87 37 84 V77 Q37 74 34 74 H33 Q30 74 30 71 Z',
      fill: c.cheese,
    },
    { d: 'M27 55 H93 A7 7 0 0 1 93 69 H27 A7 7 0 0 1 27 55 Z', fill: c.patty },
    ...['M37 58.5 L43 65.5', 'M57 58.5 L63 65.5', 'M77 58.5 L83 65.5'].map((d) => ({ d, stroke: c.grill, width: 2.6 })),
  ]
}

// Outras casas: um hambúrguer visto de lado, dentro de um selo redondo ou quadrado.
function burgerMark(c: MarkColors, badge: 'redondo' | 'quadrado'): Shape[] {
  return [
    { d: badge === 'redondo' ? circle(60, 60, 57) : 'M27 3 H93 A24 24 0 0 1 117 27 V93 A24 24 0 0 1 93 117 H27 A24 24 0 0 1 3 93 V27 A24 24 0 0 1 27 3 Z', fill: c.badge },
    { d: 'M27 52 C27 33 43 25 60 25 C77 25 93 33 93 52 Q93 55 90 55 H30 Q27 55 27 52 Z', fill: 'bun', bun: true },
    { d: 'M37 43 Q42 34 53 31.5', stroke: c.shine, width: 3.4, opacity: 0.85 },
    ...[
      [48, 41, 40],
      [60, 34, 80],
      [70, 42, -40],
      [80, 38, 50],
      [59, 48, 75],
    ].map(([x, y, r]) => ({ d: seed(x, y, r, 1.9, 3.2), fill: c.seed })),
    { d: 'M25 60 Q30 55 35 59 T45 59 T55 59 T65 59 T75 59 T85 59 T95 60 V63 H25 Z', fill: c.leaf },
    { d: 'M31 64 H89 A5.5 5.5 0 0 1 89 77 H31 A5.5 5.5 0 0 1 31 64 Z', fill: c.patty },
    { d: 'M29 62 H91 L82 68 H78 V72 Q78 75 75 75 Q72 75 72 72 V68 H52 L43 75 L34 68 Z', fill: c.cheese },
    { d: 'M29 80 H91 V85 Q91 95 80 95 H40 Q29 95 29 85 Z', fill: 'bun', bun: true },
  ]
}

export function markOf(brand: Brand): MarkData {
  if (brand.kind === 'empilha') return { shapes: empilhaMark(colors), bun: [colors.bunLight, colors.bunDark] }
  const c = { ...colors, ...brand.colors }
  return { shapes: burgerMark(c, brand.badge ?? 'redondo'), bun: [c.bunLight, c.bunDark] }
}

// O símbolo como arquivo SVG (ícone da aba e do atalho na tela inicial).
export function markSvg(brand: Brand) {
  const { shapes, bun } = markOf(brand)
  const paths = shapes
    .map((shape) => {
      const paint = shape.bun ? 'url(#pao)' : undefined
      const line = shape.width
        ? `fill="none" stroke="${paint ?? shape.stroke}" stroke-width="${shape.width}" stroke-linecap="round"`
        : `fill="${paint ?? shape.fill}"`
      return `<path d="${shape.d}" ${line}${shape.opacity ? ` opacity="${shape.opacity}"` : ''}/>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_SIZE} ${MARK_SIZE}"><defs><linearGradient id="pao" gradientUnits="userSpaceOnUse" x1="0" y1="${BUN_FROM}" x2="0" y2="${BUN_TO}"><stop offset="0" stop-color="${bun[0]}"/><stop offset="1" stop-color="${bun[1]}"/></linearGradient></defs>${paths}</svg>`
}
