import type { Layer } from '../../burger/layers'

// Peça provisória de cada camada: um disco na cor do ingrediente, com a altura certa.
// Nas próximas etapas cada tipo ganha a sua forma e textura feitas por código.
function Placeholder({ layer, shadows }: { layer: Layer; shadows: boolean }) {
  if (layer.kind === 'bun-top') {
    return (
      <mesh scale={[1, layer.height, 1]} castShadow={shadows} receiveShadow={shadows}>
        <sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={layer.color} roughness={0.5} />
      </mesh>
    )
  }
  const radius = layer.kind === 'lettuce' ? 1.12 : layer.kind === 'patty' ? 1.04 : layer.kind === 'cheese' ? 1.08 : 0.96
  return (
    <mesh position-y={layer.height / 2} castShadow={shadows} receiveShadow={shadows}>
      <cylinderGeometry args={[radius, radius, layer.height, 40]} />
      <meshStandardMaterial color={layer.color} roughness={0.6} />
    </mesh>
  )
}

export default function Ingredient({ layer, shadows }: { layer: Layer; shadows: boolean }) {
  return <Placeholder layer={layer} shadows={shadows} />
}
