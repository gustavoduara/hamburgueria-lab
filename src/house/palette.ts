import type { House, PaletteName } from './types'

// Cores da Empilha. As outras casas trocam só as que quiserem.
const base: Record<PaletteName, string> = {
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

export const paletteOf = (house: House) => ({ ...base, ...house.colors })

// As mesmas cores como variáveis de CSS, colocadas no topo da página.
export const paletteCss = (house: House) =>
  Object.entries(paletteOf(house))
    .map(([name, value]) => `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`)
    .join(';')
