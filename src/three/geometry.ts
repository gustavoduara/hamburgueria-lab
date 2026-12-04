import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { seededRandom } from '../lib/random'

// Perfil de um sólido de revolução: para t de 0 a 1 devolve [raio, altura].
export type Profile = (t: number) => [number, number]
// Ajuste fino de cada ponto depois de girar o perfil (deixa a forma irregular, como comida).
export type Displace = (point: Vector3, phi: number, t: number) => void

const point = new Vector3()

// Gira um perfil em volta do eixo Y e monta a malha com coordenadas de textura.
// "planar" projeta a textura de cima (para discos como o miolo do pão);
// "rest" também, mas antes do ajuste fino: a textura acompanha a borda irregular
// (a pele da rodela de tomate segue a borda, mesmo onde ela entorta).
export function revolve(
  profile: Profile,
  rows: number,
  segments: number,
  displace?: Displace,
  uvMode: 'lathe' | 'planar' | 'rest' = 'lathe',
  planarRadius = 1,
) {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    const [radius, y] = profile(t)
    for (let j = 0; j <= segments; j++) {
      const phi = (j / segments) * Math.PI * 2
      point.set(Math.sin(phi) * radius, y, Math.cos(phi) * radius)
      if (uvMode === 'rest') uvs.push(0.5 + point.x / (2 * planarRadius), 0.5 - point.z / (2 * planarRadius))
      displace?.(point, phi, t)
      positions.push(point.x, point.y, point.z)
      if (uvMode === 'planar') uvs.push(0.5 + point.x / (2 * planarRadius), 0.5 - point.z / (2 * planarRadius))
      else if (uvMode === 'lathe') uvs.push(j / segments, t)
    }
  }
  const cols = segments + 1
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * cols + j
      const b = a + cols
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  smoothSeams(geometry, rows, segments, profile)
  return geometry
}

// A emenda (onde o giro fecha) e os polos ganham a mesma normal dos dois lados,
// para não aparecer um risco na luz.
function smoothSeams(geometry: BufferGeometry, rows: number, segments: number, profile: Profile) {
  const normal = geometry.getAttribute('normal')
  const cols = segments + 1
  const sum = new Vector3()
  for (let i = 0; i <= rows; i++) {
    const first = i * cols
    const last = first + segments
    if (profile(i / rows)[0] < 1e-3) {
      sum.set(0, 0, 0)
      for (let j = 0; j <= segments; j++) sum.add(point.fromBufferAttribute(normal, first + j))
      sum.normalize()
      for (let j = 0; j <= segments; j++) normal.setXYZ(first + j, sum.x, sum.y, sum.z)
      continue
    }
    sum.fromBufferAttribute(normal, first).add(point.fromBufferAttribute(normal, last)).normalize()
    normal.setXYZ(first, sum.x, sum.y, sum.z)
    normal.setXYZ(last, sum.x, sum.y, sum.z)
  }
  normal.needsUpdate = true
}

// Ondulação suave em volta do círculo: soma de algumas senoides com fases sorteadas.
export function makeWobble(seed: number, terms: [frequency: number, amplitude: number][]) {
  const rand = seededRandom(seed)
  const waves = terms.map(([frequency, amplitude]) => ({ frequency, amplitude, phase: rand() * Math.PI * 2 }))
  return (phi: number) => waves.reduce((sum, w) => sum + Math.sin(phi * w.frequency + w.phase) * w.amplitude, 0)
}

// Seção quase retangular, de cantos arredondados, para anéis cortados (cebola, pimenta):
// começa no meio da face de dentro e dá a volta por baixo, por fora e por cima. "q" diz se
// um ponto da seção fica do lado de dentro (0) ou de fora (1) do anel.
export function ringSection(middle: number, width: number, height: number) {
  const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.4
  const section: Profile = (t) => {
    const theta = Math.PI + t * Math.PI * 2
    return [middle + (width / 2) * round(Math.cos(theta)), (height / 2) * (1 + round(Math.sin(theta)))]
  }
  const q = (t: number) => Math.min(1, Math.max(0, (section(t)[0] - (middle - width / 2)) / width))
  return { section, q }
}

// Disco com lateral e duas faces separadas: as faces usam textura projetada de cima
// (rodela de tomate, picles), e a lateral faz o papel da casca. "rows" dá mais voltas
// nas faces (para ondular o corte do picles); "bulge" estufa a lateral, como a fatia
// tirada de uma fruta redonda.
type DiscOptions = { rows?: number; bulge?: number }

export function discParts(radius: number, height: number, segments: number, displace?: Displace, { rows = 4, bulge = 0 }: DiscOptions = {}) {
  return {
    side: revolve((t) => [radius * (1 + bulge * Math.sin(Math.PI * t)), t * height], bulge ? 6 : 2, segments, displace),
    top: revolve((t) => [(1 - t) * radius, height], rows, segments, displace, 'rest', radius),
    bottom: revolve((t) => [t * radius, 0], rows, segments, displace, 'rest', radius),
  }
}

// Ruído suave em 2D (valores sorteados numa grade, interpolados): calombos irregulares.
export function makeNoise2D(seed: number) {
  const hash = (x: number, y: number) => {
    let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const fade = (t: number) => t * t * (3 - 2 * t)
  return (x: number, y: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = fade(x - xi)
    const yf = fade(y - yi)
    const top = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * xf
    const bottom = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * xf
    return top + (bottom - top) * yf
  }
}

// Ponto de um perfil com o mesmo ajuste usado na malha, para apoiar coisas sobre a superfície.
export function surfacePoint(profile: Profile, displace: Displace | undefined, t: number, phi: number, target = new Vector3()) {
  const [radius, y] = profile(t)
  target.set(Math.sin(phi) * radius, y, Math.cos(phi) * radius)
  displace?.(target, phi, t)
  return target
}

const ahead = new Vector3()
const behind = new Vector3()
const side = new Vector3()

// Normal da superfície por diferenças pequenas: para encostar sementes e pingos certinho.
export function surfaceNormal(profile: Profile, displace: Displace | undefined, t: number, phi: number, target = new Vector3()) {
  const e = 0.002
  surfacePoint(profile, displace, Math.min(1, t + e), phi, ahead)
  surfacePoint(profile, displace, Math.max(0, t - e), phi, behind)
  const along = ahead.sub(behind)
  surfacePoint(profile, displace, t, phi + e, side)
  surfacePoint(profile, displace, t, phi - e, behind)
  const around = side.sub(behind)
  return target.crossVectors(around, along).normalize()
}
