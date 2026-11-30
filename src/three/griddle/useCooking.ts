import { useLayoutEffect, useReducer, useRef } from 'react'
import type { Vector3 } from 'three'
import type { Layer } from '../../burger/layers'
import { now } from '../time'
import { griddleWorldPosition } from './place'
import { STAGGER } from './timeline'

export type Transfer = { start: number; from: Vector3 }

export type Cooking = {
  onGriddle: Map<string, number> // id da carne -> quando caiu na chapa
  served: Set<string> // carnes que já estão no pão
  transfers: Map<string, Transfer> // carnes voando da chapa para o pão
  total: number
}

// Decide o caminho de cada carne. Nas etapas de carne e queijo do montador, toda carne nova
// cai primeiro na chapa; ao seguir para as saladas, todas vão para o pão. Fora disso
// (burgers prontos, menos movimento), a carne já entra pronta.
export function useCooking(layers: Layer[], griddleOn: boolean, hold = false): Cooking {
  const state = useRef<Cooking>({ onGriddle: new Map(), served: new Set(), transfers: new Map(), total: 0 })
  const [, refresh] = useReducer((value: number) => value + 1, 0)
  const ids = layers.filter((layer) => layer.kind === 'patty').map((layer) => layer.id)
  const key = `${ids.join(',')}|${griddleOn}|${hold}`

  useLayoutEffect(() => {
    // com a tela de carregamento aberta nada vai para a chapa: espera ela sumir
    if (hold) return
    const s = state.current
    const t = now()
    let changed = false
    s.total = ids.length

    for (const id of [...s.onGriddle.keys()]) {
      if (!ids.includes(id)) {
        s.onGriddle.delete(id)
        changed = true
      }
    }
    for (const id of [...s.served]) {
      if (!ids.includes(id)) {
        s.served.delete(id)
        s.transfers.delete(id)
        changed = true
      }
    }

    for (const id of ids) {
      if (s.served.has(id) || s.onGriddle.has(id)) continue
      if (griddleOn) {
        // uma depois da outra, para a espátula virar cada carne na sua vez
        const last = Math.max(-Infinity, ...s.onGriddle.values())
        // a primeira espera a câmera chegar na chapa
        s.onGriddle.set(id, Number.isFinite(last) ? Math.max(t + 0.15, last + STAGGER) : t + 0.55)
      } else {
        s.served.add(id)
      }
      changed = true
    }

    if (!griddleOn && s.onGriddle.size) {
      let k = 0
      for (const id of s.onGriddle.keys()) {
        s.transfers.set(id, { start: t + 0.1 + k * 0.32, from: griddleWorldPosition(id, s.total) })
        s.served.add(id)
        k++
      }
      s.onGriddle.clear()
      changed = true
    }

    if (changed) refresh()
  }, [key]) // a chave resume tudo o que importa: quais carnes existem e se a chapa está ligada

  return state.current
}
