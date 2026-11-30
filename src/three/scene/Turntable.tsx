import { useEffect, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import { useActivity } from '../activity'
import { clamp, now } from '../time'
import type { ViewState } from '../view'

const SPEED = 0.011 // radianos por pixel arrastado
const FRICTION = 3.2 // quanto maior, mais rápido o giro solto para

// Prato giratório: arrastar para os lados gira o burger, com embalo ao soltar.
// No toque, arrastar na vertical continua rolando a página (touch-action: pan-y).
export default function Turntable({ view, children }: { view: ViewState; children: ReactNode }) {
  const group = useRef<Group>(null)
  const gl = useThree((state) => state.gl)
  const activity = useActivity()

  useEffect(() => {
    const element = gl.domElement
    let lastX = 0
    let lastY = 0
    let lastT = 0

    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      view.dragging = true
      view.velocity = 0
      lastX = event.clientX
      lastY = event.clientY
      lastT = performance.now()
      activity.setInteracting(true)
    }
    const move = (event: PointerEvent) => {
      if (!view.dragging) return
      const t = performance.now()
      const dt = Math.max(1, t - lastT) / 1000
      const turn = (event.clientX - lastX) * SPEED
      view.yaw += turn
      view.velocity = view.velocity * 0.5 + (turn / dt) * 0.5
      if (event.pointerType === 'mouse') view.pitch = clamp(view.pitch + (event.clientY - lastY) * 0.004, -0.28, 0.42)
      lastX = event.clientX
      lastY = event.clientY
      lastT = t
    }
    const up = () => {
      if (!view.dragging) return
      view.dragging = false
      // parou o dedo antes de soltar: sem embalo
      if (performance.now() - lastT > 90) view.velocity = 0
      view.velocity = clamp(view.velocity, -9, 9)
      activity.setInteracting(false)
      if (view.velocity !== 0) activity.wake(Math.min(2.4, Math.abs(view.velocity)))
    }

    element.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      element.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl, activity, view])

  const last = useRef(now())

  useFrame(() => {
    const t = now()
    const delta = t - last.current
    last.current = t
    // Conta exata do embalo que freia: dá o mesmo giro com 60 ou com 5 quadros por segundo.
    // O tempo vem do relógio próprio, porque o do react-three-fiber zera a cada pausa.
    if (!view.dragging && Math.abs(view.velocity) > 0.002) {
      const decay = Math.exp(-FRICTION * delta)
      view.yaw += (view.velocity / FRICTION) * (1 - decay)
      view.velocity *= decay
    }
    if (group.current) group.current.rotation.y = view.yaw
  })

  return <group ref={group}>{children}</group>
}
