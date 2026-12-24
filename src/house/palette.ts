import type { House, PaletteName } from './types'

type Palette = Record<PaletteName, string>

// Cores da Empilha. As outras casas trocam só as que quiserem.
const base: Omit<Palette, 'cover' | 'coverInk' | 'coverButton' | 'coverButtonInk'> = {
  ink: '#2a1d17',
  inkSoft: '#5d4c42',
  inkFaint: '#8a786b',
  paper: '#fbf3e4',
  paperDeep: '#f2e2c4',
  card: '#fffaf1',
  mustard: '#ffbe2e',
  mustardSoft: '#ffe6a6',
  mustardDeep: '#e29700',
  ketchup: '#c4321a',
  ketchupSoft: '#fbd9cf',
  ketchupDeep: '#94230f',
  pickle: '#4c7a24',
  pickleSoft: '#dcebc4',
  bun: '#e9a03b',
}

export function paletteOf(house: House): Palette {
  const colors = { ...base, ...house.colors }
  return { cover: colors.mustard, coverInk: colors.ink, coverButton: colors.ketchup, coverButtonInk: '#ffffff', ...colors }
}

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
const lighten = (hex: string, amount: number) =>
  `rgb(${channels(hex)
    .map((channel) => Math.round(channel + (255 - channel) * amount))
    .join(' ')})`
const alpha = (hex: string, amount: number) => `rgb(${channels(hex).join(' ')} / ${amount})`

const shapes = {
  adesivo: () => ({}),
  reto: () => ({
    '--radius-s': '3px',
    '--radius': '5px',
    '--radius-l': '7px',
    '--pill': '5px',
  }),
  suave: (ink: string) => ({
    '--radius': '18px',
    '--radius-l': '28px',
    '--line': `1px solid ${alpha(ink, 0.14)}`,
    '--line-thin': `1px solid ${alpha(ink, 0.18)}`,
    '--pop': `0 2px 10px ${alpha(ink, 0.1)}`,
    '--pop-l': `0 10px 30px ${alpha(ink, 0.16)}`,
    '--pop-accent': `0 4px 16px ${alpha(ink, 0.2)}`,
    '--push': '0 1px',
    '--halftone': 'linear-gradient(transparent, transparent)',
  }),
}

// As mesmas cores como variáveis de CSS, colocadas no topo da página.
export function paletteCss(house: House) {
  const colors = paletteOf(house)
  const variables: Record<string, string> = {
    ...Object.fromEntries(Object.entries(colors).map(([name, value]) => [`--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value])),
    // fundo do palco enquanto o 3D não está na frente
    '--stage': `radial-gradient(circle at 50% 62%, ${lighten(colors.mustard, 0.56)} 0%, ${lighten(colors.mustard, 0.15)} 55%, ${colors.mustard} 100%)`,
    ...shapes[house.shape ?? 'adesivo'](colors.ink),
  }
  return Object.entries(variables)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')
}
