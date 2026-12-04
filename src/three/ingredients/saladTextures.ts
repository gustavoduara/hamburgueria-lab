import { fbm, mix, mixRgb, smoothstep, valueNoise, worley } from '../procedural'
import type { SurfaceFn } from '../surfaces/fill'

// Superfícies das saladas, calculadas pixel a pixel (no worker): cor, relevo e brilho.
// Todas são vistas de cima, com x e y de -1 a 1 e a borda da peça em r = 1.

type RGB = [number, number, number]

const fract = (x: number) => x - Math.floor(x)
const hash = (x: number, y: number, seed: number) => fract(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453)
const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

// Mínimo suave: arredonda os cantos de uma região feita de várias condições.
function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

// ----- alface crespa -----

// A folha vista de cima: nervura central clara, grossa no pé; nervuras que saem dela em
// diagonal rumo à ponta; a rede miúda entre elas e o acolchoado (a folha estufa entre as
// nervuras). A borda é de um verde mais fechado e gotinhas de água dão o frescor de folha lavada.
export function lettuceField(): SurfaceFn {
  const blade: RGB = [126, 186, 56]
  const pale: RGB = [192, 222, 122]
  const ribColor: RGB = [230, 240, 186]
  const margin: RGB = [74, 134, 30]
  const spacing = 0.27
  return (u, v) => {
    const x = u * 2 - 1
    const y = v * 2 - 1
    const r = Math.hypot(x, y)
    // nervura central: um pouco torta e mais grossa no pé da folha (y = 1)
    const d = x - (0.08 * Math.sin(y * 1.7 + 0.6) + 0.05 * y)
    const ad = Math.abs(d)
    const foot = smoothstep(-1, 1, y)
    const ribHalf = mix(0.014, 0.055, foot)
    const rib = smoothstep(ribHalf, ribHalf * 0.4, ad)
    // nervuras secundárias: sobem em diagonal e curvam para a ponta perto da borda
    const warp = (fbm(u, v, 3, 3, 71) - 0.5) * 0.3
    const phase = (y + ad - 0.25 * ad * ad + warp) / spacing + (d < 0 ? 0.5 : 0)
    const across = Math.abs(phase - Math.round(phase)) * spacing * 0.7
    const veinHalf = mix(0.016, 0.005, smoothstep(0, 0.9, ad))
    const vein = smoothstep(veinHalf, veinHalf * 0.3, across) * smoothstep(ribHalf * 0.6, ribHalf * 1.5, ad)
    // mais para a borda, nervuras menores nascem entre as grandes (parece que elas se ramificam)
    const outer = smoothstep(0.3, 0.55, ad)
    const between = Math.abs(fract(phase) - 0.5) * spacing * 0.7
    const minor = smoothstep(veinHalf * 0.7, veinHalf * 0.2, between) * outer * 0.7
    // rede miúda e as bolhas do acolchoado, que estufam entre as nervuras
    const cell = worley(u, v, 26, 73)
    const net = smoothstep(0.06, 0, cell.f2 - cell.f1)
    const puff = mix(Math.sin(Math.PI * fract(phase)), Math.sin(Math.PI * fract(phase * 2)), outer)
    const blister = 1 - smoothstep(0, 0.7, worley(u, v, 11, 75).f1)
    const mottle = fbm(u, v, 5, 4, 79)
    // gotinhas de água: uma calota com brilho de vidro
    const wet = worley(u, v, 8, 83)
    const dropR = 0.1 + wet.id * 0.14
    const drop = wet.id < 0.2 ? Math.sqrt(Math.max(0, 1 - (wet.f1 / dropR) ** 2)) : 0
    const edge = smoothstep(0.45, 1, r)
    let color = mixRgb(blade, pale, smoothstep(0.3, 0, ad) * 0.5 + foot * 0.12)
    color = mixRgb(color, margin, edge * 0.6)
    color = shade(color, 0.88 + puff * 0.08 + blister * 0.05 + (mottle - 0.5) * 0.3)
    color = mixRgb(color, pale, Math.max(vein * 0.45, minor * 0.32, net * 0.12))
    color = mixRgb(color, ribColor, rib)
    if (drop > 0) color = mixRgb(color, [236, 248, 226], 0.12)
    const rough = 0.42 + (mottle - 0.5) * 0.16 + vein * 0.08 - puff * 0.06
    return {
      color,
      height: 0.42 + puff * 0.16 + blister * 0.12 - Math.max(vein, minor) * 0.14 - net * 0.03 + rib * 0.16 + drop * 0.3,
      rough: drop > 0 ? mix(rough, 0.04, Math.min(1, drop * 3)) : rough,
    }
  }
}

// ----- tomate -----

// Rodela de tomate: pele fina e lustrosa, a parede vermelha com o anel de feixes claros,
// as divisórias tortas, o miolo mais claro no centro e os gomos com gel brilhante e as
// sementes presas perto do miolo. O gel fica um pouco abaixo da polpa e brilha mais que tudo.
export function tomatoField(locules: number): SurfaceFn {
  const sector = (Math.PI * 2) / locules
  const skin: RGB = [150, 14, 8]
  const wall: RGB = [204, 34, 18]
  const wallIn: RGB = [222, 60, 34]
  const gel: RGB = [206, 50, 24]
  const gelLight: RGB = [238, 128, 62]
  const core: RGB = [230, 98, 70]
  const coreIn: RGB = [238, 150, 116]
  const seedColor: RGB = [230, 204, 136]
  const seedRim: RGB = [186, 140, 78]
  const cellSize = 0.1

  // Em que gomo o ponto cai e a distância até a borda dele (positiva por dentro).
  function locule(x: number, y: number) {
    const rho = Math.hypot(x, y)
    const a = Math.atan2(y, x)
    const bent = a + 0.1 * Math.sin(2 * a + 1.3) + 0.06 * Math.sin(3 * a + 0.4) + 0.05 * Math.sin(rho * 7)
    const k = Math.floor(bent / sector)
    const alpha = bent - (k + 0.5) * sector
    const j = ((k % locules) + locules) % locules
    const rIn = 0.19 + hash(j, 1, locules) * 0.05
    const rOut = 0.69 + hash(j, 2, locules) * 0.07
    const septum = 0.05 + hash(j, 3, locules) * 0.025
    const inside = smin(smin(rho - rIn, rOut - rho, 0.12), (sector / 2 - Math.abs(alpha)) * rho - septum, 0.12)
    return { inside, rho, a, rIn, rOut }
  }

  return (u, v) => {
    const x = u * 2 - 1
    const y = v * 2 - 1
    const here = locule(x, y)
    const { rho, a } = here
    // sementes: uma por célula sorteada, só as que caem na parte de dentro de um gomo
    let near = 9
    let halo = 0
    const gx = Math.floor(x / cellSize)
    const gy = Math.floor(y / cellSize)
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = gx + i
        const cy = gy + j
        if (hash(cx, cy, 5) > 0.85) continue
        const px = (cx + 0.2 + 0.6 * hash(cx, cy, 6)) * cellSize
        const py = (cy + 0.2 + 0.6 * hash(cx, cy, 7)) * cellSize
        const at = locule(px, py)
        if (at.inside < 0.05 || at.rho < at.rIn + 0.08 || at.rho > mix(at.rIn, at.rOut, 0.66)) continue
        const ex = px / at.rho
        const ey = py / at.rho
        const qx = x - px
        const qy = y - py
        const along = (qx * ex + qy * ey) / 0.048
        const side = (-qx * ey + qy * ex) / 0.032
        // gota: mais fina do lado do centro, onde a semente se prende
        const s = Math.hypot(along, side * (1 + 0.25 * along))
        near = Math.min(near, s)
        halo = Math.max(halo, smoothstep(1.8, 1, s))
      }
    }
    const seed = smoothstep(1, 0.7, near)
    const inLocule = smoothstep(-0.005, 0.03, here.inside)
    const placenta = smoothstep(here.rIn + 0.13, here.rIn + 0.05, rho) * inLocule
    const gelMask = inLocule * (1 - placenta)
    const skinMask = smoothstep(0.955, 0.975, rho)
    // parede: fibras do centro para a borda e o anel de feixes claros
    const turn = a / (Math.PI * 2)
    const fiber = (valueNoise(turn * 120, rho * 5, 120, 91) - 0.5) * smoothstep(0.3, 0.65, rho)
    const slot = turn * 44
    const b = ((Math.floor(slot) % 44) + 44) % 44
    const ringAt = 0.84 + 0.012 * Math.sin(a * 5) + (hash(b, 1, 9) - 0.5) * 0.05
    const size = 0.012 + hash(b, 2, 9) * 0.01
    const dot =
      smoothstep(size, size * 0.4, Math.hypot((fract(slot) - 0.5) * ((Math.PI * 2) / 44) * rho, rho - ringAt)) * (0.5 + hash(b, 3, 9) * 0.5)
    const grain = worley(u, v, 70, 93)
    const juice = fbm(u, v, 6, 3, 95)

    // a polpa clareia do lado de fora para o centro: divisórias e miolo se fundem
    let color = mixRgb(wall, wallIn, smoothstep(0.92, 0.6, rho))
    color = mixRgb(color, core, smoothstep(0.55, 0.05, rho))
    color = shade(color, 0.98 + fiber * 0.12 + (grain.f1 - 0.4) * 0.06)
    color = mixRgb(color, coreIn, smoothstep(0.1, 0, rho) * 0.6)
    color = mixRgb(color, [236, 112, 84], dot * 0.45)
    color = mixRgb(color, core, placenta * 0.8)
    // o gel é translúcido: mais escuro rente às paredes, mais claro no meio e em volta das sementes
    const gelColor = mixRgb(mixRgb(gel, gelLight, smoothstep(0, 0.14, here.inside) * 0.7), gelLight, Math.max(halo * 0.5, (juice - 0.45) * 0.6))
    color = mixRgb(color, gelColor, gelMask)
    color = mixRgb(color, mixRgb(seedRim, seedColor, smoothstep(1, 0.4, near)), seed)
    color = mixRgb(color, skin, skinMask)

    const flesh = 0.6 + fiber * 0.06 + (0.5 - grain.f1) * 0.08 - dot * 0.05
    return {
      color,
      height: mix(flesh, 0.36 + halo * 0.08, gelMask) + seed * 0.16 + skinMask * 0.03,
      rough: mix(mix(0.24 + (juice - 0.5) * 0.15, 0.05, gelMask), 0.28, seed) * (1 - skinMask) + 0.14 * skinMask,
    }
  }
}

// ----- picles -----

// Rodela de picles: casca verde-escura com listras, um anel verde logo abaixo dela, a polpa
// amarelada e translúcida com raios finos e, no meio, os três gomos com sementes ovais.
export function pickleField(): SurfaceFn {
  const skin: RGB = [46, 64, 18]
  const skinStripe: RGB = [84, 102, 32]
  const ring: RGB = [112, 132, 40]
  const flesh: RGB = [168, 164, 66]
  const fleshIn: RGB = [190, 184, 92]
  const cavity: RGB = [180, 176, 88]
  const seedColor: RGB = [222, 216, 156]
  // duas sementes por gomo, deitadas do centro para fora
  const seeds = [0, 1, 2].flatMap((k) =>
    [-1, 1].map((side) => {
      const angle = 0.4 + (k * Math.PI * 2) / 3 + side * 0.32 + (hash(k, side, 3) - 0.5) * 0.15
      const reach = 0.26 + hash(k, side, 4) * 0.05
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, ex: Math.cos(angle), ey: Math.sin(angle) }
    }),
  )
  return (u, v) => {
    const x = u * 2 - 1
    const y = v * 2 - 1
    const rho = Math.hypot(x, y)
    const a = Math.atan2(y, x)
    const turn = a / (Math.PI * 2)
    const skinMask = smoothstep(0.9, 0.93, rho)
    const ringMask = smoothstep(0.78, 0.88, rho) * (1 - skinMask)
    const cavityR = 0.42 + 0.06 * Math.cos(3 * (a - 0.4))
    const inCavity = smoothstep(cavityR + 0.02, cavityR - 0.03, rho)
    let near = 9
    for (const s of seeds) {
      const qx = x - s.x
      const qy = y - s.y
      near = Math.min(near, Math.hypot((qx * s.ex + qy * s.ey) / 0.1, (-qx * s.ey + qy * s.ex) / 0.055))
    }
    const seed = smoothstep(1, 0.8, near)
    const gel = smoothstep(1.7, 1, near)
    // as três linhas onde os gomos se encontram, mais claras
    const star = smoothstep(0.05, 0, Math.abs(Math.sin(1.5 * (a - 0.4 - Math.PI / 3))) * rho) * smoothstep(cavityR, 0.1, rho)
    const rays = (valueNoise(turn * 90, rho * 3, 90, 61) - 0.5) * smoothstep(0.4, 0.6, rho)
    const mottle = fbm(u, v, 5, 3, 63)
    const stripes = smoothstep(0.45, 0.65, valueNoise(turn * 10, 0.5, 10, 65))
    let color = mixRgb(flesh, fleshIn, smoothstep(0.75, 0.4, rho))
    color = shade(color, 0.98 + rays * 0.12 + (mottle - 0.5) * 0.1)
    color = mixRgb(color, cavity, inCavity)
    color = mixRgb(color, [204, 198, 120], star * 0.6)
    color = mixRgb(color, [196, 192, 112], gel * 0.5 * inCavity)
    color = mixRgb(color, seedColor, seed)
    color = mixRgb(color, ring, ringMask)
    color = mixRgb(color, mixRgb(skin, skinStripe, stripes), skinMask)
    return {
      color,
      height: 0.55 + rays * 0.04 - inCavity * 0.06 + seed * 0.12 + skinMask * 0.04,
      rough: 0.2 + (mottle - 0.5) * 0.12 + skinMask * 0.12 - gel * 0.05,
    }
  }
}
