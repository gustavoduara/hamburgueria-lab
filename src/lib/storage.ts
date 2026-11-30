// O armazenamento do navegador pode estar bloqueado (aba anônima, configurações).
// Nesses casos o site continua funcionando, só não lembra das coisas ao recarregar.

type Kind = 'local' | 'session'

function area(kind: Kind): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

export function readJSON<T>(kind: Kind, key: string): T | null {
  try {
    const raw = area(kind)?.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function writeJSON(kind: Kind, key: string, value: unknown) {
  try {
    area(kind)?.setItem(key, JSON.stringify(value))
  } catch {
    // sem espaço ou sem permissão: segue sem guardar
  }
}

export function removeKey(kind: Kind, key: string) {
  try {
    area(kind)?.removeItem(key)
  } catch {
    // nada a fazer
  }
}
