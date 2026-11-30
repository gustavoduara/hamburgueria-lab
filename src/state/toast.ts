import { createStore, useStore } from './store'

// Aviso curto no rodapé da tela ("Burger na sacola!"), com um link opcional.
export type Toast = { id: number; text: string; link?: { href: string; label: string } }

export const toasts = createStore<Toast | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
let counter = 0

export function showToast(text: string, link?: Toast['link']) {
  clearTimeout(timer)
  toasts.set({ id: ++counter, text, link })
  timer = setTimeout(() => toasts.set(null), 3600)
}

export const useToast = () => useStore(toasts)
