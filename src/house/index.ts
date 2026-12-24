import current from '@house'
import { paletteOf } from './palette'
import type { House } from './types'

// A casa deste site. "@house" aponta para empilha.ts, ou para o arquivo da variável CASA
// na hora de gerar o site (ver vite.config.ts).
export const house: House = current
export const palette = paletteOf(house)

// Cada casa guarda as suas coisas no navegador com o próprio nome na frente.
export const storageKey = (name: string) => `${house.id}:${name}`
