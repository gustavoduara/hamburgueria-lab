import type { Surface } from '../procedural'

export type SurfaceFn = (u: number, v: number) => Surface
export type SurfacePixels = { color: Uint8ClampedArray<ArrayBuffer>; bump: Uint8ClampedArray<ArrayBuffer>; rough: Uint8ClampedArray<ArrayBuffer> }

// A conta de cada pixel, a mesma no worker e na prévia: cor, relevo e aspereza já em RGBA.
// (O Uint8ClampedArray arredonda e prende entre 0 e 255 sozinho.)
export function fillSurface(fn: SurfaceFn, width: number, height: number): SurfacePixels {
  const length = width * height * 4
  const color = new Uint8ClampedArray(length)
  const bump = new Uint8ClampedArray(length)
  const rough = new Uint8ClampedArray(length)
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height
    for (let x = 0; x < width; x++) {
      const s = fn((x + 0.5) / width, v)
      const i = (y * width + x) * 4
      color[i] = s.color[0]
      color[i + 1] = s.color[1]
      color[i + 2] = s.color[2]
      bump[i] = bump[i + 1] = bump[i + 2] = s.height * 255
      rough[i] = rough[i + 1] = rough[i + 2] = s.rough * 255
      color[i + 3] = bump[i + 3] = rough[i + 3] = 255
    }
  }
  return { color, bump, rough }
}
