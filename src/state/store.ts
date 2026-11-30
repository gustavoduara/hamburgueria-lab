import { useSyncExternalStore } from 'react'

// Estado global mínimo: um valor, quem quer ser avisado e uma função para trocar.
export function createStore<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: T | ((current: T) => T)) {
      value = typeof next === 'function' ? (next as (current: T) => T)(value) : next
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export function useStore<T>(store: ReturnType<typeof createStore<T>>) {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

// crypto.randomUUID só existe em conexão segura (HTTPS ou localhost). Testando pelo
// celular na rede de casa (http://192.168...), o identificador sai daqui.
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
