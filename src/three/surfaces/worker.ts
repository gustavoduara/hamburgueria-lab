import { fillSurface } from './fill'
import { recipeFn, type RecipeName } from './recipes'

// Fora da thread principal: calcula as texturas pixel a pixel sem travar a animação.
type Job = { id: number; name: RecipeName; args: unknown[]; width: number; height: number }

self.onmessage = (event: MessageEvent<Job>) => {
  const { id, name, args, width, height } = event.data
  const pixels = fillSurface(recipeFn(name, args), width, height)
  self.postMessage({ id, ...pixels }, { transfer: [pixels.color.buffer, pixels.bump.buffer, pixels.rough.buffer] })
}
