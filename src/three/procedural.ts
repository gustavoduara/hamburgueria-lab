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

// ----- superfície de um alimento -----

// Um ponto da superfície: cor (0 a 255), relevo e aspereza (0 a 1). Escuro na aspereza é
// brilhante, claro é fosco. As texturas são montadas em surfaces/bake.ts.
export type Surface = { color: [number, number, number]; height: number; rough: number }
