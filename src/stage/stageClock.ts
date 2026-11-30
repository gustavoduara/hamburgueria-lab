// Até quando o 3D ainda tem ingrediente caindo ou bisnaga trabalhando.
// A tela de carregamento espera passar esse momento para não tapar a animação.
let busyUntil = 0

export function markStageBusy(seconds: number) {
  busyUntil = Math.max(busyUntil, performance.now() / 1000 + seconds)
}

export function waitForStage(maxMs = 4500): Promise<void> {
  const wait = Math.min(maxMs, Math.max(0, busyUntil * 1000 - performance.now()))
  return new Promise((resolve) => setTimeout(resolve, wait))
}
