import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'

// Kit de texturas feitas por código, pixel a pixel: ruído suave (fbm), células (worley) e
// os mapas que dão realismo: cor, relevo (bumpMap) e brilho (roughnessMap).
// As texturas "dão a volta" sem emenda, porque o ruído é periódico.

// ----- ruído de valor periódico -----

function hash2(x: number, y: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const quintic = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const mod = (a: number, n: number) => ((a % n) + n) % n

// Ruído suave em [0, 1] que se repete a cada "period" unidades.
export function valueNoise(x: number, y: number, period: number, seed: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = quintic(x - xi)
  const yf = quintic(y - yi)
  const x0 = mod(xi, period)
  const y0 = mod(yi, period)
  const x1 = mod(xi + 1, period)
  const y1 = mod(yi + 1, period)
  const a = hash2(x0, y0, seed)
  const b = hash2(x1, y0, seed)
  const c = hash2(x0, y1, seed)
  const d = hash2(x1, y1, seed)
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf
}

// Várias camadas de ruído somadas: detalhe grande e pequeno juntos. u e v vão de 0 a 1.
export function fbm(u: number, v: number, base: number, octaves: number, seed: number, gain = 0.5) {
  let sum = 0
  let amp = 1
  let norm = 0
  let freq = base
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise(u * freq, v * freq, freq, seed + o * 31) * amp
    norm += amp
    amp *= gain
    freq *= 2
  }
  return sum / norm
}

// Células numa grade que pode ser mais larga que alta (para texturas que dão a volta
// numa peça redonda: muitas células em volta e poucas na altura).
export function worleyGrid(x: number, y: number, periodX: number, periodY: number, seed: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let f1 = 9
  let f2 = 9
  let id = 0
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i
      const cy = yi + j
      const wx = mod(cx, periodX)
      const wy = mod(cy, periodY)
      const px = cx + hash2(wx, wy, seed)
      const py = cy + hash2(wx, wy, seed + 7)
      const d = Math.hypot(px - x, py - y)
      if (d < f1) {
        f2 = f1
        f1 = d
        id = hash2(wx, wy, seed + 13)
      } else if (d < f2) f2 = d
    }
  }
  return { f1, f2, id }
}

// Ruído 3D suave, para deformar as peças por dentro do espaço (sem emendas na malha).
export function makeNoise3D(seed: number) {
  const hash3 = (x: number, y: number, z: number) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(seed, 2147483647)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const noise = (x: number, y: number, z: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const zi = Math.floor(z)
    const xf = quintic(x - xi)
    const yf = quintic(y - yi)
    const zf = quintic(z - zi)
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const face = (dz: number) =>
      lerp(
        lerp(hash3(xi, yi, zi + dz), hash3(xi + 1, yi, zi + dz), xf),
        lerp(hash3(xi, yi + 1, zi + dz), hash3(xi + 1, yi + 1, zi + dz), xf),
        yf,
      )
    return lerp(face(0), face(1), zf)
  }
  // soma de oitavas, de -0,5 a 0,5
  return (x: number, y: number, z: number, octaves = 3) => {
    let sum = 0
    let amp = 1
    let norm = 0
    let f = 1
    for (let o = 0; o < octaves; o++) {
      sum += noise(x * f + o * 17.3, y * f, z * f) * amp
      norm += amp
      amp *= 0.5
      f *= 2
    }
    return sum / norm - 0.5
  }
}

// Células (worley): distância até o ponto sorteado mais próximo e o segundo mais próximo.
// Parece carne moída, miolo de pão, empanado e sementes, dependendo do uso.
export function worley(u: number, v: number, cells: number, seed: number) {
  const x = u * cells
  const y = v * cells
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let f1 = 9
  let f2 = 9
  let id = 0
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i
      const cy = yi + j
      const wx = mod(cx, cells)
      const wy = mod(cy, cells)
      const px = cx + hash2(wx, wy, seed)
      const py = cy + hash2(wx, wy, seed + 7)
      const d = Math.hypot(px - x, py - y)
      if (d < f1) {
        f2 = f1
        f1 = d
        id = hash2(wx, wy, seed + 13)
      } else if (d < f2) f2 = d
    }
  }
  return { f1, f2, id }
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Cor em hexadecimal para [r, g, b] de 0 a 255.
export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const mixRgb = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
]

// ----- montagem das texturas -----

export type PixelFn = (u: number, v: number) => [number, number, number] | number

const cache = new Map<string, CanvasTexture>()

type Options = { color?: boolean; repeat?: [number, number] }

// Preenche uma textura quadrada pixel a pixel. A função recebe u, v de 0 a 1 e devolve
// uma cor [r, g, b] (0 a 255) ou um tom de cinza (0 a 1) para relevo e brilho.
export function pixelTexture(key: string, size: number, fn: PixelFn, { color = true, repeat }: Options = {}) {
  const fullKey = `${key}@${size}`
  const hit = cache.get(fullKey)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  const data = image.data
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size
      const value = fn(u, v)
      const i = (y * size + x) * 4
      if (typeof value === 'number') {
        const g = Math.round(Math.min(1, Math.max(0, value)) * 255)
        data[i] = data[i + 1] = data[i + 2] = g
      } else {
        data[i] = value[0]
        data[i + 1] = value[1]
        data[i + 2] = value[2]
      }
      data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  if (color) texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  if (repeat) texture.repeat.set(repeat[0], repeat[1])
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 8
  cache.set(fullKey, texture)
  return texture
}

export type Surface = { color: [number, number, number]; height: number; rough: number }
export type SurfaceMaps = { map: CanvasTexture; bump: CanvasTexture; rough: CanvasTexture }

const surfaceCache = new Map<string, SurfaceMaps>()

// Uma conta por pixel e três texturas de saída: cor, relevo (bumpMap) e aspereza
// (roughnessMap: escuro = brilhante, claro = fosco). É o que tira o "plástico" da comida.
export function surfaceTextures(
  key: string,
  size: number | [number, number],
  fn: (u: number, v: number) => Surface,
  repeat?: [number, number],
) {
  const [width, height] = typeof size === 'number' ? [size, size] : size
  const fullKey = `${key}@${width}x${height}`
  const hit = surfaceCache.get(fullKey)
  if (hit) return hit
  const make = () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    return { canvas, ctx, image: ctx.createImageData(width, height) }
  }
  const color = make()
  const bump = make()
  const rough = make()
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width
      const s = fn(u, v)
      const i = (y * width + x) * 4
      color.image.data[i] = s.color[0]
      color.image.data[i + 1] = s.color[1]
      color.image.data[i + 2] = s.color[2]
      const h = Math.round(Math.min(1, Math.max(0, s.height)) * 255)
      bump.image.data[i] = bump.image.data[i + 1] = bump.image.data[i + 2] = h
      const r = Math.round(Math.min(1, Math.max(0, s.rough)) * 255)
      rough.image.data[i] = rough.image.data[i + 1] = rough.image.data[i + 2] = r
      color.image.data[i + 3] = bump.image.data[i + 3] = rough.image.data[i + 3] = 255
    }
  }
  const finish = (part: ReturnType<typeof make>, isColor: boolean) => {
    part.ctx.putImageData(part.image, 0, 0)
    const texture = new CanvasTexture(part.canvas)
    if (isColor) texture.colorSpace = SRGBColorSpace
    texture.wrapS = texture.wrapT = RepeatWrapping
    if (repeat) texture.repeat.set(repeat[0], repeat[1])
    texture.minFilter = LinearMipmapLinearFilter
    texture.anisotropy = 8
    return texture
  }
  const maps = { map: finish(color, true), bump: finish(bump, false), rough: finish(rough, false) }
  surfaceCache.set(fullKey, maps)
  return maps
}

// Calcula uma vez e reaproveita (mesma conta usada para cor, relevo e brilho de um alimento).
export function memoField(size: number, fn: (u: number, v: number) => number) {
  const field = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) field[y * size + x] = fn((x + 0.5) / size, (y + 0.5) / size)
  return (u: number, v: number) => {
    const x = Math.min(size - 1, Math.max(0, Math.floor(u * size)))
    const y = Math.min(size - 1, Math.max(0, Math.floor(v * size)))
    return field[y * size + x]
  }
}
