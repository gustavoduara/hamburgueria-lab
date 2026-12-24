import { house } from '../house'
import type { HouseDay } from '../house/types'

// Dados da casa que as páginas mostram e a situação dela agora.

export const restaurant = house
export const hours = house.hours
export const neighborhoods = house.neighborhoods

type Shift = NonNullable<HouseDay['shift']>

const hourLabel = (hour: number) => (hour === 24 ? 'meia-noite' : `${hour}h`)

export const shiftLabel = (shift: Shift | null) => (shift ? `${shiftOpen(shift)} às ${hourLabel(shift.close)}` : 'Fechado')
const shiftOpen = (shift: Shift) => `${shift.open}h`

// Situação agora, pelo relógio de quem está vendo o site.
export function openStatus(date = new Date()) {
  const today = hours.find((entry) => entry.day === date.getDay())!
  const hour = date.getHours() + date.getMinutes() / 60
  if (today.shift && hour >= today.shift.open && hour < today.shift.close) {
    return { open: true, text: `Aberto agora · fecha ${today.shift.close === 24 ? 'à meia-noite' : `às ${today.shift.close}h`}` }
  }
  if (today.shift && hour < today.shift.open) return { open: false, text: `Fechado agora · abre hoje às ${today.shift.open}h` }
  for (let i = 1; i <= 7; i++) {
    const next = hours.find((entry) => entry.day === (date.getDay() + i) % 7)!
    if (next.shift) {
      const when = i === 1 ? 'amanhã' : next.name.toLowerCase()
      return { open: false, text: `Fechado agora · abre ${when} às ${next.shift.open}h` }
    }
  }
  return { open: false, text: 'Fechado agora' }
}
