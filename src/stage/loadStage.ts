import { supportsWebGL } from './webgl'

// O 3D (three.js + react-three-fiber) fica num arquivo à parte, baixado só quando precisa.
export const loadStage = () => import('../three/Stage3D')

// Começa a baixar antes, quando a pessoa encosta num link que vai abrir o 3D.
export function preloadStage() {
  if (supportsWebGL()) loadStage().catch(() => {})
}
