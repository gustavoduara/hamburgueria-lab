import { storageKey } from '../house'
import { useSyncExternalStore } from 'react'
import { flag } from '../lib/flags'
import { readJSON, writeJSON } from '../lib/storage'

// Qualidade do 3D. "completo" tem sombras, reflexos e mais detalhe; "leve" corta o que mais
// pesa. A pessoa pode escolher; sem escolha, o site decide pelo aparelho e pela fluidez real.
export type Mode = 'completo' | 'leve'
type Choice = Mode | 'auto'

const CHOICE_KEY = storageKey('qualidade')
const SLOW_KEY = storageKey('lento') // nesta aba o 3D já ficou lento uma vez
const STILL_KEY = storageKey('parado') // 'sim' = animações desligadas; 'religado' = a pessoa pediu de volta

const isChoice = (value: unknown): value is Choice => value === 'auto' || value === 'completo' || value === 'leve'

// Sinais de aparelho modesto. Nem todo navegador informa todos (o Safari não informa memória).
function modestDevice() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4 || nav.connection?.saveData === true
}

const fromUrl = flag('leve') !== null ? 'leve' : flag('completo') !== null ? 'completo' : null
const saved = readJSON<string>('local', CHOICE_KEY)
let choice: Choice = fromUrl ?? (isChoice(saved) ? saved : 'auto')
let slow = readJSON<boolean>('session', SLOW_KEY) === true
const stillSaved = readJSON<string>('session', STILL_KEY)
let still = flag('parado') !== null || stillSaved === 'sim'
let revived = stillSaved === 'religado'
const modest = modestDevice()

type Snapshot = { mode: Mode; choice: Choice; still: boolean; auto: boolean }
let snapshot: Snapshot = compute()

function compute(): Snapshot {
  const mode: Mode = choice !== 'auto' ? choice : slow || modest ? 'leve' : 'completo'
  return { mode, choice, still, auto: choice === 'auto' }
}

const listeners = new Set<() => void>()
function publish() {
  snapshot = compute()
  listeners.forEach((listener) => listener())
}

export const useQuality = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => snapshot,
  )

export const getQuality = () => snapshot

// Botão manual: alterna entre leve e completo (e a escolha fica lembrada).
export function chooseMode(mode: Mode) {
  choice = mode
  writeJSON('local', CHOICE_KEY, mode)
  if (mode === 'completo' && still) reviveAnimations()
  else publish()
}

// O medidor viu o 3D lento no modo completo: passa para o leve (se a pessoa não escolheu).
export function reportSlow() {
  if (choice !== 'auto' || slow) return
  slow = true
  writeJSON('session', SLOW_KEY, true)
  publish()
}

// Lento até no modo leve: o burger aparece pronto e parado, com botão para religar.
export function reportVerySlow() {
  if (still || revived || choice === 'completo') return
  still = true
  writeJSON('session', STILL_KEY, 'sim')
  publish()
}

export function reviveAnimations() {
  still = false
  revived = true
  writeJSON('session', STILL_KEY, 'religado')
  publish()
}
