import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { fillSurface, type SurfacePixels } from './fill'
import SurfaceWorker from './worker.ts?worker&inline'
import { recipeFn, type RecipeArgs, type RecipeName } from './recipes'

// Texturas realistas sem travar a tela. Calcular cada pixel leva meio segundo ou mais, então:
// 1. na hora sai uma prévia pequena (1/8 do tamanho) ampliada, com a cor e as manchas certas;
// 2. a versão completa é feita num worker, em paralelo, e entra no lugar quando fica pronta.
// Sem worker (navegador antigo ou erro), a conta roda aqui mesmo, logo depois do quadro.

export type SurfaceMaps = { map: CanvasTexture; bump: CanvasTexture; rough: CanvasTexture }

type Job = { id: number; name: RecipeName; args: unknown[]; width: number; height: number }
type Slot = { worker: Worker; job: Job | null }

const cache = new Map<string, SurfaceMaps>()
const pending = new Map<number, (pixels: SurfacePixels) => void>()
const queue: Job[] = []
const listeners = new Set<() => void>()
let slots: Slot[] | null = null
let broken = false
let nextId = 1

// A cena dorme quando nada se mexe; quem desenha avisa aqui para redesenhar com a textura nova.
export function onSurfaceReady(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function runLocally(job: Job) {
  setTimeout(() => {
    const apply = pending.get(job.id)
    if (!apply) return
    pending.delete(job.id)
    try {
      apply(fillSurface(recipeFn(job.name, job.args), job.width, job.height))
    } catch {
      // fica a prévia
    }
  }, 30)
}

function fallBack() {
  broken = true
  const jobs = [...queue, ...(slots ?? []).flatMap((slot) => (slot.job ? [slot.job] : []))]
  queue.length = 0
  slots?.forEach((slot) => slot.worker.terminate())
  slots = null
  jobs.forEach(runLocally)
}

function pump() {
  if (!slots) return
  for (const slot of slots) {
    if (slot.job || !queue.length) continue
    slot.job = queue.shift()!
    slot.worker.postMessage(slot.job)
  }
}

function startWorkers() {
  if (slots || broken) return
  try {
    const count = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1))
    slots = Array.from({ length: count }, () => {
      const slot: Slot = { worker: new SurfaceWorker(), job: null }
      slot.worker.onmessage = (event: MessageEvent<SurfacePixels & { id: number }>) => {
        const { id, ...pixels } = event.data
        slot.job = null
        const apply = pending.get(id)
        pending.delete(id)
        apply?.(pixels)
        pump()
      }
      slot.worker.onerror = (event) => {
        event.preventDefault()
        fallBack()
      }
      return slot
    })
  } catch {
    broken = true
    slots = null
  }
}

function canvasLayer(width: number, height: number, preview: Uint8ClampedArray<ArrayBuffer>, pw: number, ph: number) {
  const small = document.createElement('canvas')
  small.width = pw
  small.height = ph
  small.getContext('2d')!.putImageData(new ImageData(preview, pw, ph), 0, 0)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(small, 0, 0, width, height)
  return { canvas, ctx }
}

function texture(canvas: HTMLCanvasElement, isColor: boolean, repeat?: [number, number]) {
  const t = new CanvasTexture(canvas)
  if (isColor) t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  if (repeat) t.repeat.set(repeat[0], repeat[1])
  t.minFilter = LinearMipmapLinearFilter
  t.anisotropy = 8
  return t
}

export function bakeSurface<N extends RecipeName>(name: N, args: RecipeArgs<N>, size: number | [number, number], repeat?: [number, number]): SurfaceMaps {
  const [width, height] = typeof size === 'number' ? [size, size] : size
  const key = `${name}:${JSON.stringify(args)}@${width}x${height}`
  const hit = cache.get(key)
  if (hit) return hit

  const pw = Math.max(8, Math.round(width / 8))
  const ph = Math.max(8, Math.round(height / 8))
  const preview = fillSurface(recipeFn(name, args), pw, ph)
  const layers = {
    color: canvasLayer(width, height, preview.color, pw, ph),
    bump: canvasLayer(width, height, preview.bump, pw, ph),
    rough: canvasLayer(width, height, preview.rough, pw, ph),
  }
  const maps: SurfaceMaps = {
    map: texture(layers.color.canvas, true, repeat),
    bump: texture(layers.bump.canvas, false, repeat),
    rough: texture(layers.rough.canvas, false, repeat),
  }
  cache.set(key, maps)

  const job: Job = { id: nextId++, name, args: [...args], width, height }
  pending.set(job.id, (pixels) => {
    layers.color.ctx.putImageData(new ImageData(pixels.color, width, height), 0, 0)
    layers.bump.ctx.putImageData(new ImageData(pixels.bump, width, height), 0, 0)
    layers.rough.ctx.putImageData(new ImageData(pixels.rough, width, height), 0, 0)
    maps.map.needsUpdate = maps.bump.needsUpdate = maps.rough.needsUpdate = true
    listeners.forEach((listener) => listener())
  })
  startWorkers()
  if (slots) {
    queue.push(job)
    pump()
  } else runLocally(job)
  return maps
}
