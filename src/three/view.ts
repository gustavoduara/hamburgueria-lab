// Estado compartilhado entre o giro com o dedo e a câmera, sem passar pelo React
// (muda a cada quadro e não precisa redesenhar componentes).
export type ViewState = {
  yaw: number
  velocity: number
  pitch: number
  dragging: boolean
  pouringUntil: number // enquanto uma bisnaga trabalha, a câmera abre espaço em cima
}

export const createView = (reduced: boolean): ViewState => ({
  yaw: reduced ? -0.45 : -1.05,
  // na abertura o burger dá um meio giro de apresentação, que desacelera sozinho
  velocity: reduced ? 0 : 1.6,
  pitch: 0,
  dragging: false,
  pouringUntil: 0,
})
