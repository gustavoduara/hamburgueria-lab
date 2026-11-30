import type { Layer } from '../../burger/layers'
import { BOARD_TOP } from '../constants'

// Espaço entre as camadas na vista separada.
export const EXPLODE_GAP = 0.44

export type Placed = { layer: Layer; base: number; order: number; index: number }

// Onde cada camada fica: empilhada, ou afastada das vizinhas na vista separada.
// "order" é a posição da fatia de queijo entre as fatias da mesma carne.
export function layoutStack(layers: Layer[], exploded: boolean) {
  const placed: Placed[] = []
  let y = BOARD_TOP
  const cheeseCount = new Map<number, number>()
  layers.forEach((layer, index) => {
    let order = 0
    if (layer.kind === 'cheese') {
      order = cheeseCount.get(layer.patty ?? 0) ?? 0
      cheeseCount.set(layer.patty ?? 0, order + 1)
    }
    placed.push({ layer, base: y + (exploded ? index * EXPLODE_GAP : 0), order, index })
    y += layer.height
  })
  const height = y - BOARD_TOP + (exploded ? Math.max(0, layers.length - 1) * EXPLODE_GAP : 0)
  return { placed, height }
}
