import { createContext, useContext } from 'react'
import { useFrame } from '@react-three/fiber'
import { now } from './time'

// Controla quando o 3D precisa desenhar sem parar. Animações e toques "acordam" a cena
// por alguns segundos; sem nada acontecendo ela dorme e só redesenha quando algo muda.
export type Activity = {
  wake: (seconds?: number) => void
  setInteracting: (value: boolean) => void
  tick: () => void
}

export function createActivity(onChange: (awake: boolean) => void, warmup = 1.5): Activity {
  let busyUntil = now() + warmup
  let interacting = false
  let awake = true
  const set = (value: boolean) => {
    if (awake === value) return
    awake = value
    onChange(value)
  }
  return {
    wake(seconds = 0.6) {
      busyUntil = Math.max(busyUntil, now() + seconds)
      set(true)
    },
    setInteracting(value) {
      interacting = value
      if (value) set(true)
      else busyUntil = Math.max(busyUntil, now() + 0.4)
    },
    tick() {
      if (!interacting && now() > busyUntil) set(false)
    },
  }
}

export const ActivityContext = createContext<Activity>({ wake() {}, setInteracting() {}, tick() {} })

export const useActivity = () => useContext(ActivityContext)

// Fica no fim da cena: a cada quadro confere se já dá para dormir.
export function ActivityWatcher() {
  const activity = useActivity()
  useFrame(() => activity.tick())
  return null
}
