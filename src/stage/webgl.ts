import { hasFlag } from '../lib/flags'

let cached: boolean | undefined

// O three.js atual precisa de WebGL 2. O teste cria um contexto e já o libera,
// porque celulares permitem poucos contextos abertos ao mesmo tempo.
export function supportsWebGL() {
  if (cached !== undefined) return cached
  if (hasFlag('sem3d')) return (cached = false)
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    cached = !!context
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cached = false
  }
  return cached
}
