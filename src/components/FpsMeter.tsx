import { useEffect, useRef } from 'react'
import { stats3d } from '../stage/stats'

// Contador para testar em celular de verdade: acrescente ?fps ao endereço.
// "tela" é o ritmo da página; "3D" é quanto o 3D desenhou (0 quando está pausado, que é o
// esperado com o burger parado ou fora da tela).
export default function FpsMeter() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frames = 0
    let since = performance.now()
    let raf = 0
    const loop = (time: number) => {
      frames++
      if (time - since >= 1000) {
        const page = Math.round((frames * 1000) / (time - since))
        frames = 0
        since = time
        if (box.current) {
          const parts = [`tela ${page} fps`]
          if (stats3d.active) {
            const state = stats3d.frameloop === 'always' ? `${stats3d.fps} fps` : stats3d.frameloop === 'demand' ? 'parado' : 'pausado'
            parts.push(`3D ${state}`, `modo ${stats3d.mode}`, `dpr ${stats3d.dpr.toFixed(2)}`)
            if (stats3d.triangles) parts.push(`${Math.round(stats3d.triangles / 1000)} mil triângulos`, `${stats3d.calls} desenhos`)
          }
          box.current.textContent = parts.join(' · ')
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div ref={box} className="fps-meter" aria-hidden="true">
      medindo...
    </div>
  )
}
