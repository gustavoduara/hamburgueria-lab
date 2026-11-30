import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { Layer } from '../burger/layers'
import type { WrapId } from '../data/ingredients'
import { useReducedMotion } from '../lib/motionPreference'
import { ActivityContext, ActivityWatcher, createActivity, useActivity } from './activity'
import Griddle from './griddle/Griddle'
import { useCooking } from './griddle/useCooking'
import { DetailContext, FULL } from './quality'
import CameraRig, { FOV } from './scene/CameraRig'
import Kitchen from './scene/Kitchen'
import Lights from './scene/Lights'
import Turntable from './scene/Turntable'
import { layoutStack, type Placed } from './stack/layout'
import Stack from './stack/Stack'
import Wrap from './stack/Wrap'
import { createView, type ViewState } from './view'

export type Stage3DProps = {
  layers: Layer[]
  label: string
  griddleOn?: boolean // montador nas etapas de carne e queijo: a carne passa pela chapa
  wrapped?: boolean
  wrapStyle?: WrapId
  exploded?: boolean
  hold?: boolean // tela de carregamento aberta: a montagem espera
  onToggleExplode?: () => void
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

const center = new Vector3()
const edge = new Vector3()
const right = new Vector3()

// Põe os nomes da vista separada ao lado de cada camada, acompanhando a câmera.
function LabelTracker({ placed, labels, show }: { placed: Placed[]; labels: RefObject<Map<string, HTMLElement>>; show: boolean }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  useFrame(() => {
    if (!show) return
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    for (const { layer, base } of placed) {
      const element = labels.current?.get(layer.id)
      if (!element) continue
      center.set(0, base + layer.height / 2, 0)
      edge.copy(center).addScaledVector(right, 1.22)
      center.project(camera)
      edge.project(camera)
      const y = ((1 - center.y) / 2) * size.height
      const x = ((edge.x + 1) / 2) * size.width + 6
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`
      element.style.maxWidth = `${Math.max(60, size.width - x - 8)}px`
    }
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
  exploded: boolean
  hold: boolean
  view: ViewState
  labels: RefObject<Map<string, HTMLElement>>
  onPlaced: (placed: Placed[]) => void
  onTap?: () => void
}

function Scene({ layers, shadows, reduced, griddleOn, wrapped, wrapStyle, exploded, hold, view, labels, onPlaced, onTap }: SceneProps) {
  const activity = useActivity()
  const cooking = useCooking(layers, griddleOn && !reduced, hold)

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
  const { placed, height } = layoutStack(stackLayers, exploded)
  const closedHeight = layoutStack(stackLayers, false).height
  // a bandeirinha passa do pão: a câmera reserva espaço para ela
  const headroom = stackLayers.at(-1)?.variant.includes('bandeira') ? 0.8 : 0
  const focus = onGriddle.length ? 'griddle' : 'stack'

  // qualquer mudança no burger acorda a cena para mostrar a novidade
  useEffect(() => activity.wake(1.2), [layers, exploded, activity])
  const key = placed.map((item) => `${item.layer.id}:${item.base.toFixed(3)}`).join('|')
  // avisa o palco (fora do canvas) só quando a lista muda de verdade
  useEffect(() => onPlaced(placed), [key]) // a chave resume a lista

  function tap(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    // se o dedo andou, era um giro, não um toque
    if (event.delta <= 8) onTap?.()
  }

  return (
    <>
      <Lights shadows={shadows} />
      <Kitchen shadows={shadows} />
      <Turntable view={view}>
        <group
          onClick={tap}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <Stack layers={stackLayers} exploded={exploded} hold={hold} transfers={cooking.transfers} view={view} instant={reduced} />
        </group>
        <Wrap wrapped={wrapped && !exploded} style={wrapStyle} height={closedHeight} view={view} instant={reduced} />
      </Turntable>
      <Griddle patties={onGriddle} cheeses={griddleCheeses} total={cooking.total} />
      <CameraRig height={height + headroom} focus={focus} exploded={exploded} view={view} reduced={reduced} />
      <LabelTracker placed={placed} labels={labels} show={exploded && focus === 'stack'} />
    </>
  )
}

export default function Stage3D({
  layers,
  label,
  griddleOn = false,
  wrapped = false,
  wrapStyle = 'kraft',
  exploded = false,
  hold = false,
  onToggleExplode,
  onFail,
  onReady,
}: Stage3DProps) {
  const host = useRef<HTMLDivElement>(null)
  const inView = useInView(host)
  const pageVisible = usePageVisible()
  const reduced = useReducedMotion()
  const [awake, setAwake] = useState(true)
  const activity = useMemo(() => createActivity(setAwake), [])
  const view = useMemo(() => createView(reduced), [reduced])
  const labels = useRef(new Map<string, HTMLElement>())
  const [placed, setPlaced] = useState<Placed[]>([])
  const shadows = true

  // Fora da tela: não desenha nada. Parado: só redesenha quando algo muda.
  const frameloop = !inView || !pageVisible ? 'never' : awake ? 'always' : 'demand'

  // Teclado: setas giram o burger; Enter ou espaço separam e juntam as camadas.
  function keys(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      view.velocity += event.key === 'ArrowLeft' ? -2.6 : 2.6
      activity.wake(1.5)
    } else if ((event.key === 'Enter' || event.key === ' ') && onToggleExplode) {
      event.preventDefault()
      onToggleExplode()
    }
  }

  return (
    <div
      ref={host}
      className="stage3d"
      role="img"
      aria-label={label}
      aria-roledescription="burger em 3D"
      tabIndex={0}
      onKeyDown={keys}
      data-frameloop={frameloop}
    >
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
              exploded={exploded}
              hold={hold}
              view={view}
              labels={labels}
              onPlaced={setPlaced}
              onTap={onToggleExplode}
            />
          </DetailContext.Provider>
          <ActivityWatcher />
          <FirstFrame onReady={onReady} />
        </ActivityContext.Provider>
      </Canvas>

      {/* nomes da vista separada; a posição é escrita a cada quadro pelo LabelTracker */}
      <ol className={exploded ? 'stage-labels is-open' : 'stage-labels'} aria-label="Camadas do burger, de cima para baixo">
        {[...placed].reverse().map(({ layer }) => (
          <li
            key={layer.id}
            ref={(element) => {
              if (element) labels.current.set(layer.id, element)
              else labels.current.delete(layer.id)
            }}
          >
            {layer.name}
          </li>
        ))}
      </ol>
    </div>
  )
}
