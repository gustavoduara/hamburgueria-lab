import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// Reflexos gerados por código (uma sala virtual), sem baixar imagens de ambiente.
function RoomReflections({ intensity }: { intensity: number }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  useEffect(() => {
    const generator = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const map = generator.fromScene(room, 0.04).texture
    scene.environment = map
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = null
      map.dispose()
      generator.dispose()
      room.traverse((object) => {
        const mesh = object as { geometry?: { dispose(): void } }
        mesh.geometry?.dispose()
      })
    }
  }, [gl, scene, intensity])
  return null
}

// Luz quente de lanchonete: uma principal com sombra, um contorno por trás e o céu da sala.
export default function Lights({ shadows, reflections }: { shadows: boolean; reflections: boolean }) {
  return (
    <>
      {/* sem os reflexos do modo completo, o céu da sala compensa um pouco a luz */}
      <hemisphereLight args={['#fff1dc', '#5a3c28', reflections ? 1.1 : 1.5]} />
      <directionalLight
        position={[3.2, 6.5, 4.2]}
        intensity={2.3}
        color="#fff0d8"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-3.2}
        shadow-camera-right={3.2}
        shadow-camera-top={4.2}
        shadow-camera-bottom={-2.2}
        shadow-camera-near={2}
        shadow-camera-far={16}
      />
      <directionalLight position={[-4.5, 3.2, -2.8]} intensity={1.15} color="#ffd39a" />
      {/* no modo leve os reflexos saem: economiza memória e tempo de preparo */}
      {reflections && <RoomReflections intensity={0.42} />}
    </>
  )
}
