import type { CheeseId } from '../../data/ingredients'
import { fbm, mixRgb, smoothstep, valueNoise, worley } from '../procedural'
import type { SurfaceFn } from '../surfaces/fill'

// Queijo derretido visto de perto: liso e brilhante, com bolhinhas de gordura, manchas de
// óleo que brilham mais e tom irregular onde a fatia afinou ou engrossou. A muçarela tem os
// fios da massa filada e o provolone, pintas gratinadas. A cor de base vem do material; aqui
// entra só o que a modula.
export function cheeseField(id: CheeseId): SurfaceFn {
  const gratin = id === 'provolone'
  const stringy = id === 'mucarela'
  return (u, v) => {
    const mottle = fbm(u, v, 6, 4, 11)
    const oil = fbm(u, v, 4, 3, 17)
    const cell = worley(u, v, 34, 23)
    const bubble = cell.id < 0.3 ? smoothstep(0.3, 0.1, cell.f1) : 0
    const fiber = stringy ? valueNoise(u * 5 + fbm(u, v, 3, 2, 29) * 2, v * 70, 70, 31) - 0.5 : 0
    const tone = 1 + (mottle - 0.5) * 0.16 + bubble * 0.06 + fiber * 0.1
    let color: [number, number, number] = [255 * tone, 252 * tone, 244 * tone]
    let brown = 0
    if (gratin) {
      // pintinhas douradas onde borbulhou na chapa, mais escuras no meio
      const spot = smoothstep(0.6, 0.74, fbm(u, v, 10, 4, 37))
      const blister = cell.id > 0.82 ? smoothstep(0.34, 0.12, cell.f1) : 0
      brown = Math.min(1, spot * 0.8 + blister * 0.7)
      color = mixRgb(color, [198, 132, 62], brown * 0.65)
    }
    return {
      color,
      height: 0.5 + bubble * 0.3 + (mottle - 0.5) * 0.25 + fiber * 0.2 + brown * 0.1,
      // óleo por cima brilha mais; o gratinado fica fosco
      rough: 0.3 - (oil - 0.5) * 0.35 + brown * 0.3 - bubble * 0.05,
    }
  }
}
