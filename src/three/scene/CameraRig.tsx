import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useActivity } from '../activity'
import { BOARD_RADIUS, BOARD_TOP } from '../constants'
import type { ViewState } from '../view'

export const FOV = 30
const TAN = Math.tan(((FOV * Math.PI) / 180) / 2)

const wantedPosition = new Vector3()
const wantedTarget = new Vector3()

type Props = {
  height: number // altura do que precisa caber na tela
  view: ViewState
  reduced: boolean
}

// Enquadra o burger inteiro em qualquer formato de tela, do celular em pé ao monitor largo.
export default function CameraRig({ height, view, reduced }: Props) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const activity = useActivity()
  const current = useRef<{ position: Vector3; target: Vector3 } | null>(null)

  useFrame((_, delta) => {
    const aspect = size.width / Math.max(1, size.height)
    const h = Math.max(1.3, height)
    const fitHeight = (h + 1.1) / 2 / TAN
    const fitWidth = (BOARD_RADIUS * 2 + 0.5) / 2 / (TAN * aspect)
    const distance = Math.max(fitHeight, fitWidth, 5.4) * 1.1
    const elevation = 0.34 + view.pitch

    wantedTarget.set(0, BOARD_TOP + h * 0.44, 0)
    wantedPosition.set(0, wantedTarget.y + Math.sin(elevation) * distance, Math.cos(elevation) * distance)

    if (!current.current) {
      // na abertura a câmera chega de um pouco mais longe
      const start = wantedPosition.clone()
      if (!reduced) start.multiplyScalar(1.35)
      current.current = { position: start, target: wantedTarget.clone() }
    }
    const rig = current.current
    // aproximação exponencial pelo tempo real decorrido, qualquer que seja o número de quadros
    const k = reduced ? 1 : 1 - Math.exp(-delta * 3.4)
    rig.position.lerp(wantedPosition, k)
    rig.target.lerp(wantedTarget, k)
    camera.position.copy(rig.position)
    camera.lookAt(rig.target)
    if (rig.position.distanceToSquared(wantedPosition) > 1e-4) activity.wake(0.25)
  })

  return null
}
