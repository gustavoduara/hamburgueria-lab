import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Mode } from '../stage/quality'
import { stats3d } from '../stage/stats'
import { now } from './time'

type Props = {
  mode: Mode
  still: boolean
  frameloop: string
  onSlow: () => void
  onVerySlow: () => void
}

// Mede a fluidez de verdade enquanto o 3D está animando. Lento no modo completo: passa para
// o leve. Lento até no leve: o burger fica pronto e parado. Também alimenta o contador ?fps.
export default function Perf({ mode, still, frameloop, onSlow, onVerySlow }: Props) {
  const gl = useThree((state) => state.gl)
  const dpr = useThree((state) => state.viewport.dpr)
  const measure = useRef({ frames: 0, time: 0, warm: 0, last: now() })
  const counter = useRef({ frames: 0, since: now() })

  useEffect(() => {
    stats3d.active = true
    return () => {
      stats3d.active = false
    }
  }, [])

  useEffect(() => {
    stats3d.frameloop = frameloop
    stats3d.mode = still ? `${mode}, parado` : mode
    stats3d.dpr = dpr
  }, [frameloop, mode, still, dpr])

  useFrame(() => {
    const t = now()
    const m = measure.current
    const dt = t - m.last
    m.last = t
    const c = counter.current
    c.frames++
    if (t - c.since >= 1) {
      stats3d.fps = Math.round(c.frames / (t - c.since))
      stats3d.triangles = gl.info.render.triangles
      stats3d.calls = gl.info.render.calls
      c.frames = 0
      c.since = t
    }
    // Só conta quando está animando sem parar e com a aba visível; intervalos muito
    // grandes são pausas (a cena dormiu), não lentidão.
    if (still || frameloop !== 'always' || document.hidden) return
    if (dt <= 0 || dt > 1.5) return
    // o começo é sempre mais lento (preparo dos materiais): fica de fora
    if (m.warm < 1.2) {
      m.warm += dt
      return
    }
    m.frames++
    m.time += dt
    if (m.time >= 2.5) {
      const fps = m.frames / m.time
      if (mode === 'completo' && fps < 28) onSlow()
      else if (mode === 'leve' && fps < 12) onVerySlow()
      m.frames = 0
      m.time = 0
    }
  })
  return null
}
