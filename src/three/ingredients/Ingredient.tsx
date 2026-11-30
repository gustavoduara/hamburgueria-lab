import type { Layer } from '../../burger/layers'
import { useDetail } from '../quality'
import { BunBottom, BunTop } from './Buns'
import { Patty } from './Patty'

// Peça provisória para as camadas que ainda não ganharam forma própria.
function Placeholder({ layer }: { layer: Layer }) {
  const detail = useDetail()
  const radius = layer.kind === 'lettuce' ? 1.12 : layer.kind === 'patty' ? 1.04 : layer.kind === 'cheese' ? 1.08 : 0.96
  return (
    <mesh position-y={layer.height / 2} castShadow={detail.shadows} receiveShadow={detail.shadows}>
      <cylinderGeometry args={[radius, radius, layer.height, 40]} />
      <meshStandardMaterial color={layer.color} roughness={0.6} />
    </mesh>
  )
}

// Escolhe a forma 3D de cada camada. A origem de cada peça é a base da camada.
export default function Ingredient({ layer }: { layer: Layer }) {
  switch (layer.kind) {
    case 'bun-top':
      return <BunTop variant={layer.variant} />
    case 'bun-bottom':
      return <BunBottom variant={layer.variant} />
    case 'patty':
      return <Patty variant={layer.variant} />
    default:
      return <Placeholder layer={layer} />
  }
}
