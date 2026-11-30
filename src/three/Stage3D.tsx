import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Layer } from '../burger/layers'
import type { WrapId } from '../data/ingredients'
import Wrap from './stack/Wrap'
import { stackHeight } from '../burger/layers'
import { useReducedMotion } from '../lib/motionPreference'
import { ActivityContext, ActivityWatcher, createActivity, useActivity } from './activity'
import CameraRig, { FOV } from './scene/CameraRig'
import Griddle from './griddle/Griddle'
import { useCooking } from './griddle/useCooking'
import Kitchen from './scene/Kitchen'
import Lights from './scene/Lights'
import Turntable from './scene/Turntable'
import Stack from './stack/Stack'
import { DetailContext, FULL } from './quality'
import { createView } from './view'

export type Stage3DProps = {
  layers: Layer[]
  label: string
  griddleOn?: boolean // montador nas etapas de carne e queijo: a carne passa pela chapa
  wrapped?: boolean
  wrapStyle?: WrapId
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

type SceneProps = {
  layers: Layer[]
  shadows: boolean
  reduced: boolean
  griddleOn: boolean
  wrapped: boolean
  wrapStyle: WrapId
}

function Scene({ layers, shadows, reduced, griddleOn, wrapped, wrapStyle }: SceneProps) {
  const activity = useActivity()
  const view = useMemo(() => createView(reduced), [reduced])
  const cooking = useCooking(layers, griddleOn && !reduced)

  // Carnes ainda na chapa (e o queijo delas) ficam fora da pilha até irem para o pão.
  const pattyIds = new Set(layers.filter((layer) => layer.kind === 'patty').map((layer) => layer.id))
  const stackLayers = layers.filter((layer) => {
    if (layer.kind === 'patty') return cooking.served.has(layer.id)
    if (layer.kind === 'cheese') {
      const owner = `patty-${layer.patty}`
      return !pattyIds.has(owner) || cooking.served.has(owner)
    }
    return true
  })
  const onGriddle = layers
    .filter((layer) => layer.kind === 'patty' && cooking.onGriddle.has(layer.id))
    .map((layer) => ({ layer, start: cooking.onGriddle.get(layer.id)! }))
  const griddleCheeses = layers.filter((layer) => layer.kind === 'cheese' && cooking.onGriddle.has(`patty-${layer.patty}`))
  const height = stackHeight(stackLayers)
  // a bandeirinha passa do pão: a câmera reserva espaço para ela
  const headroom = stackLayers.at(-1)?.variant.includes('bandeira') ? 0.8 : 0

  // qualquer mudança no burger acorda a cena para mostrar a novidade
  useEffect(() => activity.wake(1.2), [layers, activity])

  return (
    <>
      <Lights shadows={shadows} />
      <Kitchen shadows={shadows} />
      <Turntable view={view}>
        <Stack layers={stackLayers} transfers={cooking.transfers} view={view} instant={reduced} />
        <Wrap wrapped={wrapped} style={wrapStyle} height={height} view={view} instant={reduced} />
      </Turntable>
      <Griddle patties={onGriddle} cheeses={griddleCheeses} total={cooking.total} />
      <CameraRig height={height + headroom} focus={onGriddle.length ? 'griddle' : 'stack'} view={view} reduced={reduced} />
    </>
  )
}

export default function Stage3D({
  layers,
  label,
  griddleOn = false,
  wrapped = false,
  wrapStyle = 'kraft',
  onFail,
  onReady,
}: Stage3DProps) {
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
            <Scene
              layers={layers}
              shadows={shadows}
              reduced={reduced}
              griddleOn={griddleOn}
              wrapped={wrapped}
              wrapStyle={wrapStyle}
            />
          </DetailContext.Provider>
          <ActivityWatcher />
          <FirstFrame onReady={onReady} />
        </ActivityContext.Provider>
      </Canvas>
    </div>
  )
}
