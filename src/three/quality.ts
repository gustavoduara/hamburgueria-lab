import { createContext, useContext } from 'react'

// Nível de detalhe do 3D. O modo leve corta o que mais pesa em celulares modestos:
// sombras, reflexos, quantidade de sementes e de partículas e a suavidade das malhas.
export type Detail = {
  mode: 'completo' | 'leve'
  shadows: boolean
  physical: boolean // materiais com verniz (brilho de pão pincelado, molho, queijo)
  segments: number // voltas das peças redondas
  seeds: number
  particles: number
}

export const FULL: Detail = { mode: 'completo', shadows: true, physical: true, segments: 72, seeds: 90, particles: 26 }
export const LIGHT: Detail = { mode: 'leve', shadows: false, physical: false, segments: 40, seeds: 44, particles: 8 }

export const DetailContext = createContext<Detail>(FULL)
export const useDetail = () => useContext(DetailContext)
