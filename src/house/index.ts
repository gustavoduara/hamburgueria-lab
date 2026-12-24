import current from '@house'
import { paletteOf } from './palette'
import type { House } from './types'

// A casa deste site. "@house" aponta para empilha.ts, ou para o arquivo da variável CASA
// na hora de gerar o site (ver vite.config.ts).
export const house: House = current
export const palette = paletteOf(house)

// "o Bar do Zé" -> "do Bar do Zé" e "ao Bar do Zé"; "a Empilha" -> "da Empilha" e "à Empilha"
export const ofHouse = `d${house.the}`
export const toHouse = `a${house.the}`.replace(/^aa /, 'à ')

// Cada casa guarda as suas coisas no navegador com o próprio nome na frente.
export const storageKey = (name: string) => `${house.id}:${name}`
