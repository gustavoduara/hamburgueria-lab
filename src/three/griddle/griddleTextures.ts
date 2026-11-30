import { seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'

// Aço da chapa: escovado, com marcas de uso, manchas de óleo e o centro mais quente.
export const griddleTexture = () =>
  makeTexture('chapa', 512, 512, (ctx, w, h) => {
    const rand = seededRandom(404)
    ctx.fillStyle = '#2c2826'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'}, ${0.03 + rand() * 0.06})`
      ctx.lineWidth = 0.6 + rand()
      const y = rand() * h
      ctx.beginPath()
      ctx.moveTo(rand() * w * 0.2, y)
      ctx.lineTo(w * (0.6 + rand() * 0.4), y + (rand() - 0.5) * 4)
      ctx.stroke()
    }
    for (let i = 0; i < 40; i++) {
      const x = rand() * w
      const y = rand() * h
      const r = 18 + rand() * 60
      const stain = ctx.createRadialGradient(x, y, 0, x, y, r)
      stain.addColorStop(0, `rgba(${rand() > 0.6 ? '90, 52, 22' : '15, 10, 8'}, ${0.25 + rand() * 0.3})`)
      stain.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = stain
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const heat = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.55)
    heat.addColorStop(0, 'rgba(120, 60, 25, 0.35)')
    heat.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = heat
    ctx.fillRect(0, 0, w, h)
  })

// Brilho alaranjado de calor, usado como luz própria fraca no centro da chapa.
export const griddleGlowTexture = () =>
  makeTexture('chapa-calor', 128, 128, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    glow.addColorStop(0, 'rgba(255, 120, 40, 1)')
    glow.addColorStop(0.6, 'rgba(160, 50, 10, 0.4)')
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
  })

// Fumaça: um floco macio e transparente.
export const smokeTexture = () =>
  makeTexture('fumaca', 128, 128, (ctx, w, h) => {
    const rand = seededRandom(8)
    for (let i = 0; i < 7; i++) {
      const x = w / 2 + (rand() - 0.5) * 34
      const y = h / 2 + (rand() - 0.5) * 34
      const r = 26 + rand() * 22
      const puff = ctx.createRadialGradient(x, y, 0, x, y, r)
      puff.addColorStop(0, 'rgba(255,255,255,0.42)')
      puff.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = puff
      ctx.fillRect(0, 0, w, h)
    }
  })
