import { seededRandom } from '../../lib/random'
import { makeTexture } from '../textures'

// Nervuras da folha de alface, partindo do centro. Tons de cinza: multiplicam a cor da folha.
export const lettuceTexture = () =>
  makeTexture('alface', 512, 512, (ctx, w, h) => {
    const rand = seededRandom(13)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 + rand() * 0.2
      ctx.strokeStyle = `rgba(235, 255, 200, ${0.55 + rand() * 0.3})`
      ctx.lineWidth = 3 + rand() * 4
      ctx.beginPath()
      ctx.moveTo(w / 2, h / 2)
      let x = w / 2
      let y = h / 2
      for (let k = 1; k <= 10; k++) {
        x = w / 2 + Math.cos(angle + Math.sin(k * 0.7) * 0.05) * k * 25
        y = h / 2 + Math.sin(angle + Math.sin(k * 0.7) * 0.05) * k * 25
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      // nervuras menores saindo da principal
      for (let k = 2; k < 9; k++) {
        const bx = w / 2 + Math.cos(angle) * k * 25
        const by = h / 2 + Math.sin(angle) * k * 25
        const side = rand() > 0.5 ? 1 : -1
        ctx.lineWidth = 1 + rand()
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(bx + Math.cos(angle + side * 0.8) * 22, by + Math.sin(angle + side * 0.8) * 22)
        ctx.stroke()
      }
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '120,150,90'}, 0.12)`
      ctx.beginPath()
      ctx.arc(rand() * w, rand() * h, 2 + rand() * 6, 0, Math.PI * 2)
      ctx.fill()
    }
  })

// Rodela de tomate vista de cima: polpa, gominhos com gel e sementes, e a pele na borda.
export const tomatoTexture = () =>
  makeTexture('tomate', 512, 512, (ctx, w, h) => {
    const rand = seededRandom(21)
    const cx = w / 2
    const cy = h / 2
    const R = w * 0.5
    ctx.fillStyle = '#c92a1e'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e8432f'
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.93, 0, Math.PI * 2)
    ctx.fill()
    const lobes = 4
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2 + 0.3
      const lx = cx + Math.cos(a) * R * 0.48
      const ly = cy + Math.sin(a) * R * 0.48
      const gel = ctx.createRadialGradient(lx, ly, 0, lx, ly, R * 0.34)
      gel.addColorStop(0, '#f6b25a')
      gel.addColorStop(0.7, '#f08a4c')
      gel.addColorStop(1, '#e8432f')
      ctx.fillStyle = gel
      ctx.beginPath()
      ctx.ellipse(lx, ly, R * 0.3, R * 0.21, a, 0, Math.PI * 2)
      ctx.fill()
      for (let s = 0; s < 9; s++) {
        const sa = a + (rand() - 0.5) * 0.9
        const sr = R * (0.38 + rand() * 0.2)
        ctx.fillStyle = '#f7e6a8'
        ctx.beginPath()
        ctx.ellipse(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 5, 3, sa, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.fillStyle = '#f2765a'
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.16, 0, Math.PI * 2)
    ctx.fill()
  })

// Picles ondulado: casca verde-escura, polpa clara e o anel de sementes.
export const pickleTexture = () =>
  makeTexture('picles', 256, 256, (ctx, w, h) => {
    const rand = seededRandom(33)
    const cx = w / 2
    const cy = h / 2
    const R = w * 0.5
    ctx.fillStyle = '#4c6b1d'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#a2b54a'
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.86, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c9d57a'
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rand() * 0.2
      ctx.fillStyle = '#eef0c2'
      ctx.beginPath()
      ctx.ellipse(cx + Math.cos(a) * R * 0.32, cy + Math.sin(a) * R * 0.32, 7, 4, a, 0, Math.PI * 2)
      ctx.fill()
    }
  })
