// Relógio único das animações, em segundos. Toda animação é calculada a partir do tempo
// real decorrido, então segue certa mesmo quando o aparelho desenha poucos quadros.
export const now = () => performance.now() / 1000

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

// Aproxima "current" de "target" no mesmo ritmo, qualquer que seja o intervalo entre quadros.
export const damp = (current: number, target: number, speed: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-speed * dt))

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const easeOutBack = (t: number, s = 1.6) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2
