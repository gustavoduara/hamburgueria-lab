import { seededRandom } from '../../lib/random'
import { makeTexture, shade } from '../textures'

// Relevo fino da casca: pontinhos claros e escuros que quebram o liso perfeito do computador.
export const crustBumpTexture = () =>
  makeTexture(
    'pao-relevo',
    256,
    256,
    (ctx, w, h) => {
      const rand = seededRandom(5)
      ctx.fillStyle = '#808080'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 1400; i++) {
        const light = rand() > 0.5
        ctx.fillStyle = light ? `rgba(255,255,255,${0.05 + rand() * 0.1})` : `rgba(0,0,0,${0.05 + rand() * 0.12})`
        ctx.beginPath()
        ctx.arc(rand() * w, rand() * h, 0.6 + rand() * 2.4, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    { color: false, repeat: [7, 3] },
  )

// Miolo do pão visto de cima: furinhos, variação de tom e a borda mais escura da casca.
// Selado na manteiga, ganha um dourado com manchas de chapa.
export function crumbTexture(base: string, toasted: boolean) {
  return makeTexture(`miolo-${base}-${toasted}`, 256, 256, (ctx, w, h) => {
    const rand = seededRandom(9)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 70; i++) {
      const x = rand() * w
      const y = rand() * h
      const r = 10 + rand() * 30
      const blob = ctx.createRadialGradient(x, y, 0, x, y, r)
      blob.addColorStop(0, rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(120,80,40,0.1)')
      blob.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = blob
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 900; i++) {
      const x = rand() * w
      const y = rand() * h
      const rx = 0.7 + rand() * 2.6
      const ry = rx * (0.45 + rand() * 0.6)
      const angle = rand() * Math.PI
      ctx.fillStyle = `rgba(110, 70, 35, ${0.18 + rand() * 0.2})`
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255, 250, 235, 0.25)'
      ctx.beginPath()
      ctx.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.45, ry * 0.45, angle, 0, Math.PI * 2)
      ctx.fill()
    }
    if (toasted) {
      ctx.globalCompositeOperation = 'multiply'
      const toast = ctx.createRadialGradient(w / 2, h / 2, w * 0.05, w / 2, h / 2, w * 0.5)
      toast.addColorStop(0, '#e2a456')
      toast.addColorStop(0.8, '#d08a3a')
      toast.addColorStop(1, '#b87630')
      ctx.fillStyle = toast
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 26; i++) {
        const x = w * 0.15 + rand() * w * 0.7
        const y = h * 0.15 + rand() * h * 0.7
        const r = 6 + rand() * 16
        const spot = ctx.createRadialGradient(x, y, 0, x, y, r)
        spot.addColorStop(0, 'rgba(150, 90, 40, 0.6)')
        spot.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = spot
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    const ring = ctx.createRadialGradient(w / 2, h / 2, w * 0.4, w / 2, h / 2, w * 0.5)
    ring.addColorStop(0, 'rgba(0,0,0,0)')
    ring.addColorStop(0.75, shade(base, -0.3).replace('rgb', 'rgba').replace(')', ', 0.45)'))
    ring.addColorStop(1, shade(base, -0.55))
    ctx.fillStyle = ring
    ctx.fillRect(0, 0, w, h)
  })
}
