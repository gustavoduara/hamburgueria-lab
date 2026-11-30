// Movimento vertical das camadas, calculado por fórmula a partir do tempo:
// queda com gravidade e quiques cada vez menores, ou mola quando precisa subir.
// Como tudo sai de uma conta, o resultado é o mesmo com 60 ou com 5 quadros por segundo.

const GRAVITY = 26
const BOUNCE = 0.27 // quanto da velocidade sobra depois de bater
const STIFFNESS = 15
const DAMPING = 0.62

export type Motion = {
  mode: 'rest' | 'fall' | 'spring'
  t0: number
  y0: number
  v0: number
  target: number
}

export type Impact = { time: number; speed: number }
export type Sample = { y: number; v: number; impact: Impact | null; done: boolean }

export const rest = (y: number): Motion => ({ mode: 'rest', t0: 0, y0: y, v0: 0, target: y })

export const dropFrom = (height: number, target: number, at: number): Motion => ({
  mode: 'fall',
  t0: at,
  y0: target + height,
  v0: 0,
  target,
})

function sampleFall(m: Motion, t: number): Sample {
  let y0 = m.y0
  let v0 = m.v0
  let t0 = m.t0
  let impact: Impact | null = null
  for (let hop = 0; hop < 5; hop++) {
    const disc = v0 * v0 + 2 * GRAVITY * (y0 - m.target)
    if (disc < 0) break
    const tau = (v0 + Math.sqrt(disc)) / GRAVITY
    const dt = t - t0
    if (dt < tau) return { y: y0 + v0 * dt - 0.5 * GRAVITY * dt * dt, v: v0 - GRAVITY * dt, impact, done: false }
    const hit = GRAVITY * tau - v0
    impact = { time: t0 + tau, speed: hit }
    const up = hit * BOUNCE
    if (up < 0.45) break
    y0 = m.target
    v0 = up
    t0 += tau
  }
  return { y: m.target, v: 0, impact, done: true }
}

function sampleSpring(m: Motion, t: number): Sample {
  const dt = Math.max(0, t - m.t0)
  const zw = DAMPING * STIFFNESS
  const wd = STIFFNESS * Math.sqrt(1 - DAMPING * DAMPING)
  const a = m.y0 - m.target
  const b = (m.v0 + zw * a) / wd
  const decay = Math.exp(-zw * dt)
  const cos = Math.cos(wd * dt)
  const sin = Math.sin(wd * dt)
  const y = m.target + decay * (a * cos + b * sin)
  const v = decay * (-zw * (a * cos + b * sin) + (-a * wd * sin + b * wd * cos))
  return { y, v, impact: null, done: decay * (Math.abs(a) + Math.abs(b)) < 0.0008 }
}

export function sample(m: Motion, t: number): Sample {
  if (m.mode === 'rest' || t < m.t0) {
    const y = m.mode === 'fall' && t < m.t0 ? m.y0 : m.target
    return { y, v: 0, impact: null, done: m.mode === 'rest' }
  }
  return m.mode === 'fall' ? sampleFall(m, t) : sampleSpring(m, t)
}

// Muda o destino sem pulo: parte da posição e da velocidade atuais.
// Para baixo, cai e quica (se acomoda); para cima, sobe com uma mola curta.
export function retarget(m: Motion, target: number, t: number): Motion {
  if (Math.abs(target - m.target) < 1e-5) return m
  const s = sample(m, t)
  if (target < s.y - 1e-4) return { mode: 'fall', t0: t, y0: s.y, v0: Math.min(0, s.v), target }
  return { mode: 'spring', t0: t, y0: s.y, v0: s.v, target }
}

// Achatadinho rápido quando bate: dá a sensação de peso.
export function squash(impact: Impact | null, t: number) {
  if (!impact) return 0
  const dt = t - impact.time
  if (dt < 0 || dt > 0.6) return 0
  const amount = Math.min(0.16, impact.speed * 0.018)
  return amount * Math.exp(-dt * 11) * Math.cos(dt * 30)
}
