import { createStore, useStore } from './store'

// Tela de carregamento com a logo e o círculo de progresso.
// Cada ação abre a tela com um texto; enquanto houver algo pendente (página ou 3D baixando)
// o círculo para perto do fim, e só completa quando tudo chegou e o tempo mínimo passou.
export type LoaderView = { label: string; progress: number; closing: boolean }

export const loader = createStore<LoaderView | null>(null)
export const useLoader = () => useStore(loader)
export const useLoaderVisible = () => useStore(loader) !== null

const MAX_WAIT = 8000 // nunca prende a pessoa por mais que isso
const FINISH_HOLD = 180 // dá tempo de ver o círculo completo

let started = 0
let minMs = 0
let pending = 0
let timer: ReturnType<typeof setInterval> | undefined
let finishing: ReturnType<typeof setTimeout> | undefined
let label = ''
let waiters: (() => void)[] = []

function publish(progress: number, closing = false) {
  loader.set({ label, progress, closing })
}

function finish() {
  clearInterval(timer)
  timer = undefined
  publish(100)
  finishing = setTimeout(() => {
    // some com um esmaecer rápido (o CSS cuida disso enquanto "closing" é verdadeiro)
    publish(100, true)
    finishing = setTimeout(() => {
      loader.set(null)
      const done = waiters
      waiters = []
      done.forEach((resolve) => resolve())
    }, 160)
  }, FINISH_HOLD)
}

function tick() {
  const elapsed = performance.now() - started
  const ready = elapsed >= minMs && pending <= 0
  if (ready || elapsed > MAX_WAIT) return finish()
  // enquanto espera, o círculo anda até 92% e desacelera
  const progress = Math.min(92, Math.round((1 - Math.exp(-elapsed / Math.max(260, minMs * 0.55))) * 92))
  publish(progress)
}

// Abre (ou reaproveita) a tela. Resolve quando ela some.
export function startLoading(text: string, minimum = 600): Promise<void> {
  label = text
  if (finishing) {
    clearTimeout(finishing)
    finishing = undefined
  }
  if (!timer) {
    started = performance.now()
    minMs = minimum
    publish(0)
    timer = setInterval(tick, 40)
  } else {
    minMs = Math.max(minMs, performance.now() - started + minimum * 0.5)
  }
  return new Promise((resolve) => waiters.push(resolve))
}

// Algo começou a carregar (página nova, 3D): a tela espera até a função devolvida ser chamada.
export function holdLoading() {
  pending++
  let released = false
  return () => {
    if (released) return
    released = true
    pending--
  }
}

export const isLoading = () => loader.get() !== null

// Abre a tela e faz a ação perto do fim, ainda coberta. Se a ação trocar de página,
// a mesma tela continua aberta até a página nova chegar (sem piscar duas vezes).
export function loadingThen(text: string, minimum: number, action: () => void) {
  const done = startLoading(text, minimum)
  setTimeout(action, minimum * 0.7)
  return done
}
