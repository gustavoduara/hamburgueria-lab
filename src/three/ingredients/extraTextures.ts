import { fbm, mix, mixRgb, smoothstep, valueNoise, worley, worleyGrid } from '../procedural'
import type { SurfaceFn } from '../surfaces/fill'

// Superfícies dos extras, calculadas pixel a pixel (no worker): cor, relevo e brilho.

type RGB = [number, number, number]

const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

// Ruído para peças que não dão a volta (têm começo e fim): período tão longo que não repete.
const noise = (x: number, y: number, seed: number) => valueNoise(x, y, 4096, seed)
function layered(x: number, y: number, octaves: number, seed: number) {
  let sum = 0
  let amp = 1
  let norm = 0
  let f = 1
  for (let o = 0; o < octaves; o++) {
    sum += noise(x * f, y * f, seed + o * 31) * amp
    norm += amp
    amp *= 0.5
    f *= 2
  }
  return sum / norm
}

// ----- bacon -----

// Fatia frita de ponta a ponta (u ao longo da fatia, v de uma borda à outra): faixas de
// carne e gordura que ondulam, fiozinhos de gordura no meio da carne, a gordura derretida
// cor de âmbar com bolhinhas, as rugas de quando a fatia encolheu na chapa e as bordas e
// pontas mais tostadas. A gordura brilha mais que a carne.
export function baconField(): SurfaceFn {
  const LENGTH = 6.3 // comprimento da fatia, em larguras
  const lean: RGB = [134, 42, 24]
  const leanDark: RGB = [84, 24, 12]
  const fat: RGB = [238, 190, 126]
  const fatCooked: RGB = [206, 136, 66]
  const fatBrown: RGB = [168, 96, 42]
  const charred: RGB = [66, 26, 12]
  // onde a gordura vira carne e vice-versa, de uma borda à outra
  const bounds = [0.13, 0.38, 0.5, 0.79]
  return (u, v) => {
    const X = u * LENGTH
    let band = 0
    let nearest = 1
    for (let i = 0; i < bounds.length; i++) {
      const at = bounds[i] + (layered(X * 0.9, i * 5.3, 3, 11 + i) - 0.5) * 0.14
      if (v > at) band++
      nearest = Math.min(nearest, Math.abs(v - at))
    }
    const soft = smoothstep(0, 0.025, nearest)
    let leanness = band % 2 ? 0.5 + 0.5 * soft : 0.5 - 0.5 * soft
    // fiozinhos de gordura correndo no meio da carne
    const streak = smoothstep(0.7, 0.8, noise(X * 1.2, v * 26, 13))
    leanness *= 1 - 0.7 * streak
    // tostado: manchas, as bordas e as pontas
    const patches = layered(X * 2, v * 2, 4, 17)
    const edge = smoothstep(0.1, 0, Math.min(v, 1 - v)) * 0.8 + smoothstep(0.3, 0, Math.min(X, LENGTH - X))
    const toast = Math.min(1, smoothstep(0.55, 0.78, patches) * 0.75 + edge * 0.7 + patches * 0.2)
    // rugas atravessadas e bolhinhas na gordura
    const wrinkle = Math.sin(X * 9 + layered(X * 0.7, v * 2, 2, 19) * 6)
    const cell = worleyGrid(X * 7, v * 7, 4096, 4096, 21)
    const bubble = cell.id < 0.5 ? (1 - leanness) * smoothstep(0.4, 0.1, cell.f1) : 0
    const grain = layered(X * 5, v * 5, 3, 29)

    // a gordura doura de um jeito desigual; a carne tem as fibras correndo ao longo da fatia
    const fatTone = mixRgb(fat, fatCooked, smoothstep(0.3, 0.7, layered(X * 1.5, v * 4, 3, 31)))
    const fiber = noise(X * 0.6, v * 60, 37)
    let color = mixRgb(fatTone, shade(lean, 0.9 + fiber * 0.2), leanness)
    color = mixRgb(color, leanDark, leanness * layered(X * 3, v * 3, 3, 23) * 0.6)
    color = mixRgb(color, mixRgb(fatBrown, charred, leanness), toast * 0.75)
    color = shade(color, 0.95 + bubble * 0.08 + (grain - 0.5) * 0.12)
    return {
      color,
      height: 0.5 + wrinkle * 0.07 + bubble * 0.15 + (grain - 0.5) * 0.2 + leanness * (0.04 + fiber * 0.05) + toast * 0.06,
      rough: mix(0.26, 0.44, leanness) + toast * 0.22 - bubble * 0.08,
    }
  }
}

// ----- ovo frito -----

// A clara vista de cima (borda em r = 1): branca e opaca onde é grossa, um pouco
// translúcida onde afina, com bolhinhas do óleo e a borda rendada, dourada e crocante.
export function eggWhiteField(): SurfaceFn {
  const white: RGB = [250, 247, 238]
  const thin: RGB = [232, 228, 212]
  const golden: RGB = [214, 150, 70]
  const brown: RGB = [150, 86, 34]
  return (u, v) => {
    const x = u * 2 - 1
    const y = v * 2 - 1
    const r = Math.hypot(x, y) + (fbm(u, v, 3, 4, 41) - 0.5) * 0.24
    const thinness = smoothstep(0.5, 0.85, r)
    const crisp = smoothstep(0.8, 0.97, r)
    // renda: bolhas redondas que estouraram na fritura, cada uma com a beirada mais tostada
    const lace = worley(u, v, 26, 43)
    const holeR = 0.22 + lace.id * 0.2
    const ring = lace.id < 0.75 ? Math.exp(-(((lace.f1 - holeR) / 0.07) ** 2)) : 0
    const pocket = lace.id < 0.75 ? smoothstep(holeR, holeR * 0.6, lace.f1) : 0
    const blister = worley(u, v, 14, 47)
    const size = 0.2 + blister.id * 0.25
    const bubble = blister.id < 0.2 ? smoothstep(size, size * 0.4, blister.f1) : 0
    const browned = fbm(u, v, 8, 3, 49)
    let color = mixRgb(white, thin, thinness * 0.8)
    color = shade(color, 1 - bubble * 0.04)
    let laceColor = mixRgb(golden, brown, smoothstep(0.35, 0.75, browned) * 0.7)
    laceColor = mixRgb(laceColor, [236, 190, 116], pocket * 0.6)
    laceColor = mixRgb(laceColor, brown, Math.min(1, ring * 0.8 + smoothstep(0.9, 1, r) * 0.7))
    color = mixRgb(color, laceColor, crisp)
    return {
      color,
      height: 0.45 + bubble * 0.18 + crisp * (pocket * 0.3 - ring * 0.08 + (browned - 0.5) * 0.2),
      rough: mix(0.22 - bubble * 0.05, 0.6, crisp),
    }
  }
}

// ----- empanado das onion rings -----

// Farinha de rosca frita (u em volta do anel, v em volta do tubo): grãos que estufam, as
// pontas mais douradas e tostadas, as frestas mais claras e com óleo brilhando.
export function breadingField(): SurfaceFn {
  const golden: RGB = [222, 150, 52]
  const light: RGB = [240, 196, 104]
  const toasted: RGB = [160, 86, 26]
  return (u, v) => {
    const big = worleyGrid(u * 40, v * 12, 40, 12, 51)
    const small = worleyGrid(u * 96, v * 29, 96, 29, 53)
    const crumb = 1 - smoothstep(0, 0.75, big.f1)
    const grit = 1 - smoothstep(0, 0.7, small.f1)
    const crack = smoothstep(0.08, 0, big.f2 - big.f1)
    const tone = fbm(u, v, 6, 3, 55)
    const height = Math.min(1, Math.max(0, crumb * 0.55 + grit * 0.3 - crack * 0.15 + (tone - 0.5) * 0.2))
    let color = mixRgb(light, golden, smoothstep(0.15, 0.6, height))
    color = mixRgb(color, toasted, smoothstep(0.55, 0.85, height + (big.id - 0.5) * 0.3) * 0.7)
    return { color, height, rough: 0.62 - crack * 0.3 - (1 - crumb) * 0.15 }
  }
}
