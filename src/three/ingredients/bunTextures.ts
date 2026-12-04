import { fbm, makeNoise3D, mix, mixRgb, rgb, smoothstep, worleyGrid } from '../procedural'
import type { SurfaceFn } from '../surfaces/fill'
import { bottomProfile, topProfile } from './bunShapes'

// Casca do pão, pixel a pixel. A conta é feita no ponto 3D da superfície (o perfil girado),
// então poros, ruguinhas e manchas ficam do mesmo tamanho em todo lugar e não viram raios
// no topo da cúpula, como aconteceria esticando uma textura comum em volta do pão.
// A cor de forno vem dos vértices; aqui entram os detalhes que a modulam.
// "glossFrom" é onde começa o pincelado de ovo (mais liso e brilhante) no perfil.
export function crustField(part: 'top' | 'bottom', glossy: boolean): SurfaceFn {
  const profile = part === 'top' ? topProfile : bottomProfile
  const glossFrom = 0.42
  const mottleNoise = makeNoise3D(107)
  const wrinkleNoise = makeNoise3D(103)
  const poreNoise = makeNoise3D(91)
  const crackNoise = makeNoise3D(97)
  return (u, v) => {
    // o canvas entra de cabeça para baixo na textura (flipY): v = 0 aqui é o fim do perfil
    const t = 1 - v
    const [r, y] = profile(t)
    const a = u * Math.PI * 2
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    const gloss = glossy ? smoothstep(glossFrom - 0.06, glossFrom + 0.1, t) : 0
    const mottle = mottleNoise(x * 3, y * 3, z * 3, 4)
    // vincos suaves de massa que esticou no forno
    const wrinkle = 1 - smoothstep(0, 0.07, Math.abs(wrinkleNoise(x * 7, y * 7, z * 7, 3)))
    // furinhos de bolha, raros e rasos; quase somem onde o ovo pincelado alisou a casca
    const pore = smoothstep(0.34, 0.46, poreNoise(x * 120, y * 120, z * 120, 1)) * mix(0.8, 0.3, gloss)
    // craquelado finíssimo da casca
    const crack = 1 - smoothstep(0, 0.03, Math.abs(crackNoise(x * 38, y * 38, z * 38, 2)))
    const tone = 1 - pore * 0.14 - mottle * 0.18 - crack * 0.04 - wrinkle * 0.03
    return {
      color: [250 * tone, 244 * tone, 236 * tone],
      height: 0.55 - pore * 0.18 - crack * 0.04 + wrinkle * 0.08 + mottle * 0.3,
      rough: mix(0.66, 0.34, gloss) + mottle * 0.14 + pore * 0.15 + crack * 0.06,
    }
  }
}

// Miolo cortado visto de cima: alvéolos de tamanhos diferentes e paredes claras. Selado na
// manteiga, doura por cima (o fundo dos furinhos não encosta na chapa e fica claro).
// Na beirada aparece um fio da casca dourada.
export function crumbField(base: string, crust: string, toasted: boolean): SurfaceFn {
  const light = rgb(base)
  const edge = rgb(crust)
  return (u, v) => {
    const big = worleyGrid(u * 26, v * 26, 26, 26, 211)
    const small = worleyGrid(u * 70, v * 70, 70, 70, 223)
    const holeBig = big.id < 0.4 ? smoothstep(0.34, 0.08, big.f1) * (0.5 + big.id) : 0
    const holeSmall = smoothstep(0.3, 0.08, small.f1) * (small.id < 0.55 ? 1 : 0.3)
    const hole = Math.max(holeBig, holeSmall * 0.8)
    const soft = fbm(u, v, 5, 3, 229)
    let color = mixRgb(light, [light[0] * 0.78, light[1] * 0.72, light[2] * 0.62], hole * 0.75)
    color = mixRgb(color, [255, 252, 240], (soft - 0.5) * 0.25 + 0.05)
    if (toasted) {
      // onde encostou mais na chapa doura mais; pintinhas de manteiga caramelizada mais escuras
      const contact = fbm(u, v, 6, 4, 233)
      const caramel = smoothstep(0.55, 0.8, fbm(u, v, 12, 3, 239))
      const k = (0.5 + contact * 0.4 + caramel * 0.25) * (1 - hole * 0.7)
      color = [color[0] * mix(1, 0.84, k), color[1] * mix(1, 0.58, k), color[2] * mix(1, 0.3, k)]
      // os furinhos continuam aparecendo: ficam na sombra, abaixo da parte tostada
      color = [color[0] * (1 - hole * 0.25), color[1] * (1 - hole * 0.3), color[2] * (1 - hole * 0.35)]
    }
    const r = Math.hypot(u - 0.5, v - 0.5) * 2
    const ring = smoothstep(0.93, 1, r) * 0.6
    color = mixRgb(color, edge, ring)
    return {
      color,
      height: 0.65 - hole * 0.55 + (soft - 0.5) * 0.15 - ring * 0.1,
      rough: 0.85 - (toasted ? 0.15 : 0) + hole * 0.1,
    }
  }
}
