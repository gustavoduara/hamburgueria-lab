import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Layer } from '../burger/layers'
import { stackHeight } from '../burger/layers'
import { useReducedMotion } from '../lib/motionPreference'
import { ActivityContext, ActivityWatcher, createActivity, useActivity } from './activity'
import CameraRig, { FOV } from './scene/CameraRig'
import Kitchen from './scene/Kitchen'
import Lights from './scene/Lights'
import Turntable from './scene/Turntable'
import Stack from './stack/Stack'
import { DetailContext, FULL } from './quality'
import { createView } from './view'

export type Stage3DProps = {
  layers: Layer[]
  label: string
  onFail: () => void
  onReady?: () => void
}

// Só desenha enquanto o palco aparece na tela e a aba está aberta.
function useInView(target: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const element = target.current
    if (!element || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '60px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [target])
  return visible
}

function usePageVisible() {
  const [visible, setVisible] = useState(!document.hidden)
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return visible
}

// Avisa a página quando o primeiro quadro já foi desenhado.
function FirstFrame({ onReady }: { onReady?: () => void }) {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    requestAnimationFrame(() => onReady?.())
  })
  return null
}

type SceneProps = { layers: Layer[]; shadows: boolean; reduced: boolean }

function Scene({ layers, shadows, reduced }: SceneProps) {
  const activity = useActivity()
  const view = useMemo(() => createView(reduced), [reduced])
  const height = stackHeight(layers)

  // qualquer mudança no burger acorda a cena para mostrar a novidade
  useEffect(() => activity.wake(1.2), [layers, activity])

  return (
    <>
      <Lights shadows={shadows} />
      <Kitchen shadows={shadows} />
      <Turntable view={view}>
        <Stack layers={layers} />
      </Turntable>
      <CameraRig height={height} view={view} reduced={reduced} />
    </>
  )
}

export default function Stage3D({ layers, label, onFail, onReady }: Stage3DProps) {
  const host = useRef<HTMLDivElement>(null)
  const inView = useInView(host)
  const pageVisible = usePageVisible()
  const reduced = useReducedMotion()
  const [awake, setAwake] = useState(true)
  const activity = useMemo(() => createActivity(setAwake), [])
  const shadows = true

  // Fora da tela: não desenha nada. Parado: só redesenha quando algo muda.
  const frameloop = !inView || !pageVisible ? 'never' : awake ? 'always' : 'demand'

  return (
    <div ref={host} className="stage3d" role="img" aria-label={label} data-frameloop={frameloop}>
      <Canvas
        frameloop={frameloop}
        dpr={[1, 1.75]}
        shadows={shadows ? 'percentage' : false}
        camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 3, 10] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        style={{ touchAction: 'pan-y' }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.05
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            // ao sair da página o contexto também é solto; isso não é falha
            if (gl.domElement.isConnected) onFail()
          })
        }}
      >
        <ActivityContext.Provider value={activity}>
          <DetailContext.Provider value={FULL}>
            <Scene layers={layers} shadows={shadows} reduced={reduced} />
          </DetailContext.Provider>
          <ActivityWatcher />
          <FirstFrame onReady={onReady} />
        </ActivityContext.Provider>
      </Canvas>
    </div>
  )
}
