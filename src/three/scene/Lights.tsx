import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import {
  BackSide,
  BoxGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type Material,
} from 'three'

// Estúdio de foto de comida montado por código: um rebatedor grande e macio na frente,
// um filete de luz atrás para desenhar o contorno, luz de cima e o rebote quente da madeira.
// Ele vira o "reflexo" dos materiais brilhantes (pão pincelado, queijo, molho, tomate).
function buildStudio() {
  const studio = new Scene()
  const room = new Mesh(
    new BoxGeometry(40, 20, 40),
    new MeshBasicMaterial({ color: new Color('#3b2a1f').multiplyScalar(0.55), side: BackSide }),
  )
  room.position.y = 6
  studio.add(room)

  const panel = (width: number, height: number, color: string, power: number, x: number, y: number, z: number) => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }),
    )
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0.6, 0)
    studio.add(mesh)
  }
  panel(7, 5, '#fff1de', 7, -6, 7, 7) // principal, grande e macia
  panel(1.6, 9, '#eaf1ff', 9, 7, 4, -6) // filete de contorno atrás
  panel(10, 3, '#fff6ea', 2.4, 0, 11, 1) // luz de cima
  panel(9, 2.2, '#ffc58c', 1.6, 2, -0.4, 8) // rebote quente da bancada
  panel(5, 4, '#ffe9cf', 1.4, -9, 3, -4) // preenchimento do lado
  return studio
}

function StudioReflections({ intensity }: { intensity: number }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  useEffect(() => {
    const generator = new PMREMGenerator(gl)
    const studio = buildStudio()
    const map = generator.fromScene(studio, 0.035).texture
    scene.environment = map
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = null
      map.dispose()
      generator.dispose()
      studio.traverse((object) => {
        const mesh = object as Mesh
        mesh.geometry?.dispose()
        ;(mesh.material as Material | undefined)?.dispose()
      })
    }
  }, [gl, scene, intensity])
  return null
}

// Luz principal com sombra macia (vem do mesmo lado do rebatedor grande), contorno por trás
// e um céu fraco. No modo leve não há reflexos de estúdio, então o céu da sala ajuda mais.
export default function Lights({ shadows, reflections }: { shadows: boolean; reflections: boolean }) {
  return (
    <>
      <hemisphereLight args={['#fff3e2', '#6b4a33', reflections ? 0.45 : 1.45]} />
      <directionalLight
        position={[-4.2, 6.8, 5]}
        intensity={reflections ? 2.1 : 2.4}
        color="#ffeedd"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={5}
        shadow-bias={-0.00025}
        shadow-normalBias={0.02}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-1.8}
        shadow-camera-near={3}
        shadow-camera-far={16}
      />
      {/* contorno frio por trás: separa o burger do fundo, como em foto de estúdio */}
      <directionalLight position={[5, 4.5, -5.5]} intensity={reflections ? 1.7 : 1.3} color="#eef2ff" />
      <directionalLight position={[3, 1.2, 6]} intensity={0.35} color="#ffc896" />
      {reflections && <StudioReflections intensity={0.85} />}
    </>
  )
}
