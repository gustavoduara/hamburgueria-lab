import { Vector3 } from 'three'

// A chapa fica na bancada, à direita da tábua.
export const GRIDDLE_POS = new Vector3(4.7, 0, -0.35)
export const GRIDDLE_SIZE = { width: 5.6, depth: 4.3, height: 0.26 }
export const GRIDDLE_TOP = GRIDDLE_SIZE.height

// Lugar de cada carne na chapa (em relação ao centro), conforme quantas estão sendo feitas.
export function slotFor(index: number, total: number): [number, number] {
  if (total <= 1) return [0, 0]
  if (total === 2) return [index === 0 ? -1.22 : 1.22, 0.05]
  return ([
    [-1.3, 0.72],
    [1.3, 0.72],
    [0, -1.02],
  ] as [number, number][])[index % 3]
}

export const pattyIndex = (id: string) => Number(id.split('-')[1] ?? 0)

// Posição no mundo da base de uma carne que está na chapa.
export function griddleWorldPosition(id: string, total: number, lift = 0) {
  const [x, z] = slotFor(pattyIndex(id), total)
  return new Vector3(GRIDDLE_POS.x + x, GRIDDLE_TOP + lift, GRIDDLE_POS.z + z)
}
