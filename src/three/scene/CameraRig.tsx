import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Vector3 } from 'three'
import { useActivity } from '../activity'
import { now } from '../time'
import { BOARD_RADIUS, BOARD_TOP } from '../constants'
import { GRIDDLE_POS, GRIDDLE_SIZE } from '../griddle/place'
import type { ViewState } from '../view'

export const FOV = 30
const TAN = Math.tan(((FOV * Math.PI) / 180) / 2)

const wantedPosition = new Vector3()
const wantedTarget = new Vector3()

export type Focus = 'stack' | 'griddle'

type Props = {
  height: number // altura do burger que precisa caber na tela
  focus: Focus
  exploded: boolean
  view: ViewState
  reduced: boolean
}

// Enquadra o burger (ou a chapa) inteiro em qualquer formato de tela, do celular em pé
// ao monitor largo, e passeia de um para o outro sem cortes.
export default function CameraRig({ height, focus, exploded, view, reduced }: Props) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const activity = useActivity()
  const current = useRef<{ position: Vector3; target: Vector3 } | null>(null)
  // Relógio próprio: o do react-three-fiber zera quando a cena pausa e volta,
  // e aí a câmera perderia o tempo que passou.
  const last = useRef(now())
  const shift = useRef(0)

  useFrame(() => {
    const t = now()
    const delta = t - last.current
    last.current = t
    const aspect = size.width / Math.max(1, size.height)
    let frameHeight: number
    let frameWidth: number
    let elevation = 0.34 + view.pitch
    if (focus === 'griddle') {
      wantedTarget.set(GRIDDLE_POS.x, 0.55, GRIDDLE_POS.z + 0.2)
      frameHeight = 3.1
      frameWidth = GRIDDLE_SIZE.width + 0.4
      elevation = 0.62 // um pouco mais de cima, para ver a chapa toda
    } else {
      const h = Math.max(1.3, height)
      // com a bisnaga no ar, sobe o enquadramento para ela aparecer inteira
      const pouring = t < view.pouringUntil ? 1.5 : 0
      wantedTarget.set(0, BOARD_TOP + h * 0.44 + pouring * 0.45, 0)
      frameHeight = h + 1.1 + pouring
      frameWidth = BOARD_RADIUS * 2 + 0.5
    }
    // Na vista separada sobra espaço à direita para os nomes: em tela estreita o burger
    // vai um pouco para a esquerda (deslocando o centro da imagem, sem mexer na câmera).
    const wantShift = exploded && focus === 'stack' ? (size.width < 640 ? 0.17 : 0.1) : 0
    if (exploded && focus === 'stack') {
      frameWidth = frameWidth * (1 + wantShift * 2.4)
      // folga em cima para o botão do palco não cobrir o nome da primeira camada
      frameHeight += 0.9
      wantedTarget.y += 0.45
    }
    const distance = Math.max(frameHeight / 2 / TAN, frameWidth / 2 / (TAN * aspect), 4.6) * 1.1
    wantedPosition.set(
      wantedTarget.x,
      wantedTarget.y + Math.sin(elevation) * distance,
      wantedTarget.z + Math.cos(elevation) * distance,
    )

    if (!current.current) {
      // na abertura a câmera chega de um pouco mais longe
      const start = wantedPosition.clone()
      if (!reduced) start.multiplyScalar(1.35)
      current.current = { position: start, target: wantedTarget.clone() }
    }
    const rig = current.current
    // aproximação exponencial pelo tempo real decorrido, qualquer que seja o número de quadros
    const k = reduced ? 1 : 1 - Math.exp(-delta * 3.2)
    rig.position.lerp(wantedPosition, k)
    rig.target.lerp(wantedTarget, k)
    camera.position.copy(rig.position)
    camera.lookAt(rig.target)
    shift.current = reduced ? wantShift : shift.current + (wantShift - shift.current) * (1 - Math.exp(-delta * 5))
    if (camera instanceof PerspectiveCamera) {
      if (Math.abs(shift.current) > 0.002) camera.setViewOffset(size.width, size.height, size.width * shift.current, 0, size.width, size.height)
      else if (camera.view?.enabled) camera.clearViewOffset()
    }
    if (Math.abs(shift.current - wantShift) > 0.002) activity.wake(0.2)
    if (rig.position.distanceToSquared(wantedPosition) > 1e-4) activity.wake(0.25)
  })

  return null
}
