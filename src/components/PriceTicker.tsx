import { useEffect, useRef, useState } from 'react'
import { money } from '../lib/money'
import { useReducedMotion } from '../lib/motionPreference'

const DURATION = 380 // ms

// Valor em reais que rola até o novo preço, seguindo o relógio (não a quantidade de quadros).
export default function PriceTicker({ cents, className }: { cents: number; className?: string }) {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(cents)
  const from = useRef(cents)
  const shownRef = useRef(cents)

  useEffect(() => {
    if (reduced) {
      shownRef.current = cents
      setShown(cents)
      return
    }
    from.current = shownRef.current
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION)
      const eased = 1 - (1 - t) ** 3
      const value = Math.round(from.current + (cents - from.current) * eased)
      shownRef.current = value
      setShown(value)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [cents, reduced])

  return (
    <span className={className} aria-hidden="true">
      {money(shown)}
    </span>
  )
}
