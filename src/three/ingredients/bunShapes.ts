import { LAYER_HEIGHT } from '../../burger/layers'
import type { Profile } from '../geometry'

// Formato do pão, separado do componente para o worker de texturas também usar.

export const TOP_H = LAYER_HEIGHT['bun-top']
export const BOTTOM_H = LAYER_HEIGHT['bun-bottom']

// Pão de cima: base reta (o corte), borda arredondada e cúpula de travesseiro.
export const topProfile: Profile = (t) => {
  if (t < 0.16) {
    const k = t / 0.16
    return [k * 0.93, 0.012 * k]
  }
  if (t < 0.3) {
    const a = ((t - 0.16) / 0.14) * (Math.PI / 2)
    return [0.93 + 0.075 * Math.sin(a), 0.012 + 0.13 * (1 - Math.cos(a))]
  }
  const theta = ((t - 0.3) / 0.7) * (Math.PI / 2)
  return [1.005 * Math.cos(theta) ** 0.8, 0.142 + (TOP_H - 0.142) * Math.sin(theta) ** 0.93]
}

// Pão de baixo: fundo reto, lateral levemente estufada e o corte em cima (sem tampa:
// o miolo é uma peça à parte, com textura própria).
export const bottomProfile: Profile = (t) => {
  if (t < 0.15) return [(t / 0.15) * 0.9, 0]
  if (t < 0.32) {
    const a = ((t - 0.15) / 0.17) * (Math.PI / 2)
    return [0.9 + 0.1 * Math.sin(a), 0.1 * (1 - Math.cos(a))]
  }
  if (t < 0.8) {
    const k = (t - 0.32) / 0.48
    return [1 + 0.014 * Math.sin(k * Math.PI), 0.1 + k * (BOTTOM_H - 0.06 - 0.1)]
  }
  const a = ((t - 0.8) / 0.2) * (Math.PI / 2)
  return [0.945 + 0.055 * Math.cos(a), BOTTOM_H - 0.06 + 0.06 * Math.sin(a)]
}

// Percorrido da borda para o centro, para a face ficar virada para cima.
export const crumbProfile: Profile = (t) => [(1 - t) * 0.945, BOTTOM_H - 0.002 + 0.008 * (1 - (1 - t) ** 2)]
