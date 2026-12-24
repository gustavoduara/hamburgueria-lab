import type { Layer } from '../../burger/layers'
import { useDetail } from '../quality'
import { BunBottom, BunTop } from './Buns'
import { Cheese } from './Cheese'
import { Patty } from './Patty'
import { Lettuce, Onion, Pickles, Tomato } from './Salads'
import { Bacon, Egg, Jalapeno, OnionRings } from './Extras'
import { Corn } from './Corn'
import { Sauce } from './Sauce'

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

type Props = {
  layer: Layer
  meltFrom?: number | null // queijo: quando começa a derreter (null = já derretido); molho: quando a bisnaga começa
  order?: number // queijo: posição entre as fatias da mesma carne
}

// Escolhe a forma 3D de cada camada. A origem de cada peça é a base da camada.
export default function Ingredient({ layer, meltFrom = null, order = 0 }: Props) {
  switch (layer.kind) {
    case 'bun-top':
      return <BunTop variant={layer.variant} />
    case 'bun-bottom':
      return <BunBottom variant={layer.variant} />
    case 'patty':
      return <Patty variant={layer.variant} />
    case 'cheese':
      return <Cheese variant={layer.variant} order={order} meltFrom={meltFrom} under={layer.under} />
    case 'lettuce':
      return <Lettuce id={layer.id} />
    case 'tomato':
      return <Tomato id={layer.id} />
    case 'onion':
      return <Onion id={layer.id} />
    case 'pickles':
      return <Pickles id={layer.id} />
    case 'bacon':
      return <Bacon id={layer.id} />
    case 'egg':
      return <Egg id={layer.id} />
    case 'rings':
      return <OnionRings id={layer.id} />
    case 'jalapeno':
      return <Jalapeno id={layer.id} />
    case 'corn':
      return <Corn id={layer.id} />
    case 'sauce':
      return <Sauce variant={layer.variant} id={layer.id} pourAt={meltFrom} />
    default:
      return <Placeholder layer={layer} />
  }
}
