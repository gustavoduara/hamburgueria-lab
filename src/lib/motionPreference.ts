import { useSyncExternalStore } from 'react'

// Preferência do sistema por menos movimento. Acompanha mudanças feitas com o site aberto.
const query = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined

export const prefersReducedMotion = () => query?.matches ?? false

function subscribe(callback: () => void) {
  query?.addEventListener?.('change', callback)
  return () => query?.removeEventListener?.('change', callback)
}

export const useReducedMotion = () => useSyncExternalStore(subscribe, prefersReducedMotion, () => false)
