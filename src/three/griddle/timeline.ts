import { clamp, easeInOutCubic, easeOutCubic } from '../time'

// Roteiro de uma carne na chapa, em segundos a partir do momento em que ela cai.
export const DROP = 0.45 // cai crua na chapa
export const SEAR = 1.6 // sela o primeiro lado (as marcas aparecem por baixo)
export const FLIP = 1.05 // espátula entra, levanta e vira
export const FINISH = 1.3 // termina o segundo lado
export const COOK_TOTAL = DROP + SEAR + FLIP + FINISH
export const FLIP_START = DROP + SEAR
export const STAGGER = 1.15 // espaço entre uma carne e outra, para a espátula não se atrapalhar

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export type PattyMoment = {
  y: number // altura acima da chapa
  turn: number // 0 = como caiu, 1 = virada (meia volta)
  cookTop: number
  cookBottom: number
  cookSide: number
  marksTop: number
  marksBottom: number
  sizzle: number // força da fumaça
}

// Estado da carne em cada instante. Por ser uma conta do tempo, a animação fica certa
// mesmo se o aparelho desenhar poucos quadros: só se veem menos passos intermediários.
export function pattyAt(t: number): PattyMoment {
  const y =
    t < DROP
      ? 1.3 * (1 - (clamp(t / DROP) ** 2))
      : t < FLIP_START + FLIP * 0.3
        ? 0
        : flipHeight(Math.min(1, (t - FLIP_START) / FLIP))
  const sear = clamp((t - DROP) / SEAR)
  const finish = clamp((t - FLIP_START - FLIP) / FINISH)
  const flip = clamp((t - FLIP_START) / FLIP)
  const turn = easeInOutCubic(clamp((flip - 0.38) / 0.42))
  const sizzle = t < DROP ? 0 : t < COOK_TOTAL ? 1 : Math.max(0, 1 - (t - COOK_TOTAL) / 2.2)
  return {
    y,
    turn,
    cookBottom: sear,
    marksBottom: smooth(0.15, 1, sear),
    cookTop: 0.18 * sear + 0.82 * finish,
    marksTop: smooth(0.1, 1, finish),
    cookSide: 0.55 * sear + 0.45 * finish,
    sizzle,
  }
}

// Durante a virada: sobe na espátula, dá a volta no ar e pousa com um quique pequeno.
function flipHeight(f: number) {
  if (f < 0.3) return 0
  if (f < 0.42) return 0.28 * easeOutCubic((f - 0.3) / 0.12)
  if (f < 0.82) {
    const k = (f - 0.42) / 0.4
    return 0.28 + 0.75 * Math.sin(k * Math.PI)
  }
  const k = (f - 0.82) / 0.18
  return 0.28 * (1 - k) ** 2 + 0.05 * Math.sin(k * Math.PI)
}

// Onde a espátula está: 0 = descansando na beira da chapa, 1 = embaixo da carne.
export function spatulaAt(t: number) {
  const f = (t - FLIP_START) / FLIP
  if (f < 0 || f > 1) return { reach: 0, tilt: 0, lift: 0 }
  const reach = f < 0.3 ? easeInOutCubic(f / 0.3) : f < 0.8 ? 1 : 1 - easeInOutCubic((f - 0.8) / 0.2)
  const tilt = f < 0.38 ? 0 : f < 0.62 ? easeOutCubic((f - 0.38) / 0.24) : f < 0.8 ? 1 - (f - 0.62) / 0.18 : 0
  const lift = f < 0.3 ? 0 : f < 0.42 ? easeOutCubic((f - 0.3) / 0.12) : f < 0.8 ? 1 : 0
  return { reach, tilt, lift }
}
