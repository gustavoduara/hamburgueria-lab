import type { Layer } from '../../burger/layers'
import { BOARD_TOP } from '../constants'
import Ingredient from '../ingredients/Ingredient'

// Empilha as camadas sobre a tábua, cada uma começando onde a de baixo termina.
export default function Stack({ layers, shadows }: { layers: Layer[]; shadows: boolean }) {
  let y = BOARD_TOP
  return (
    <group>
      {layers.map((layer) => {
        const base = y
        y += layer.height
        return (
          <group key={layer.id} position-y={base}>
            <Ingredient layer={layer} shadows={shadows} />
          </group>
        )
      })}
    </group>
  )
}
