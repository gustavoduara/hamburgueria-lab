import { useMemo } from 'react'
import { useDetail } from '../quality'
import { MeshStandardMaterial } from 'three'
import { BOARD_HEIGHT, BOARD_RADIUS, WALL_Z } from '../constants'
import { blobTexture, signTexture, tileTexture, wallShadeTexture } from './kitchenTextures'
import { bakeSurface } from '../surfaces/bake'

// Bancada de madeira, parede de azulejos com a placa da casa e a tábua onde o burger é montado.
export default function Kitchen({ shadows }: { shadows: boolean }) {
  const detail = useDetail()
  const size = detail.mode === 'leve' ? 256 : 512
  const board = useMemo(() => {
    const wood = bakeSurface('madeira', ['tabua'], size)
    const top = new MeshStandardMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: 3, roughnessMap: wood.rough, roughness: 1 })
    const side = new MeshStandardMaterial({ color: '#a9743f', roughness: 0.75 })
    return [side, top, side]
  }, [size])
  const counter = useMemo(() => bakeSurface('madeira', ['bancada'], size, [6, 2]), [size])

  return (
    <group>
      {/* bancada */}
      {/* vai até a parede, sem fresta entre a bancada e os azulejos */}
      <mesh position={[2, -0.3, -0.2]} receiveShadow={shadows}>
        <boxGeometry args={[30, 0.6, 9.6]} />
        <meshStandardMaterial map={counter.map} bumpMap={counter.bump} bumpScale={4} roughnessMap={counter.rough} roughness={1} />
      </mesh>

      {/* parede */}
      <mesh position={[2, 4.4, WALL_Z]}>
        <planeGeometry args={[36, 9]} />
        <meshStandardMaterial map={tileTexture()} roughness={0.42} />
      </mesh>
      <mesh position={[2, 1.2, WALL_Z + 0.01]}>
        <planeGeometry args={[36, 2.6]} />
        <meshBasicMaterial map={wallShadeTexture()} transparent depthWrite={false} />
      </mesh>

      {/* placa da casa */}
      <mesh position={[0, 2.05, WALL_Z + 0.03]}>
        <planeGeometry args={[3.3, 1.03]} />
        <meshStandardMaterial
          map={signTexture()}
          emissiveMap={signTexture()}
          emissive="#ffffff"
          emissiveIntensity={0.35}
          transparent
          roughness={0.55}
        />
      </mesh>

      {/* tábua */}
      <mesh position={[0, BOARD_HEIGHT / 2, 0]} material={board} castShadow={shadows} receiveShadow={shadows}>
        <cylinderGeometry args={[BOARD_RADIUS, BOARD_RADIUS + 0.03, BOARD_HEIGHT, 64]} />
      </mesh>
      {!shadows && (
        <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[BOARD_RADIUS * 2.9, BOARD_RADIUS * 2.9]} />
          <meshBasicMaterial map={blobTexture()} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}
