import { useEffect } from 'react'
import { LogoMark } from '../brand/Logo'
import { holdLoading, useLoader } from '../state/loader'

const RADIUS = 70
const LENGTH = 2 * Math.PI * RADIUS

// Logo no meio e o círculo de progresso em volta.
export default function LoadingScreen() {
  const view = useLoader()
  if (!view) return null
  return (
    <div className={view.closing ? 'loading-screen is-closing' : 'loading-screen'}>
      <div
        className="loading-ring"
        role="progressbar"
        aria-label={view.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={view.progress}
      >
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle className="loading-track" cx="80" cy="80" r={RADIUS} />
          <circle
            className="loading-arc"
            cx="80"
            cy="80"
            r={RADIUS}
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - view.progress / 100)}
          />
        </svg>
        <LogoMark size={104} />
      </div>
      <p className="loading-label" aria-live="polite">
        {view.label}
      </p>
      <p className="loading-percent" aria-hidden="true">
        {view.progress}%
      </p>
    </div>
  )
}

// Usado como "fallback" do Suspense: enquanto ele existe, a tela de carregamento espera.
export function LoadingHold() {
  useEffect(() => holdLoading(), [])
  return null
}
