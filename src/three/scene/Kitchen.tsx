import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { BOARD_HEIGHT, BOARD_RADIUS, WALL_Z } from '../constants'
import { blobTexture, boardTexture, counterTexture, signTexture, tileTexture, wallShadeTexture } from './kitchenTextures'

// Bancada de madeira, parede de azulejos com a placa da casa e a tábua onde o burger é montado.
export default function Kitchen({ shadows }: { shadows: boolean }) {
  const board = useMemo(() => {
    const top = new MeshStandardMaterial({ map: boardTexture(), roughness: 0.72 })
    const side = new MeshStandardMaterial({ color: '#b8834d', roughness: 0.8 })
    return [side, top, side]
  }, [])

  return (
    <group>
      {/* bancada */}
      <mesh position={[2, -0.3, 0.2]} receiveShadow={shadows}>
        <boxGeometry args={[30, 0.6, 7.2]} />
        <meshStandardMaterial map={counterTexture()} roughness={0.78} />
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
