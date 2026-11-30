// Dados da casa. Tudo é fictício: nome, endereço, bairros, horários e taxas.

export const restaurant = {
  name: 'Empilha',
  tagline: 'Hamburgueria de montar',
  street: 'Rua das Chapas Quentes, 240',
  district: 'Vila Gergelim',
  city: 'Cidade Fictícia (SP)',
  pickupTime: '15–20 min',
}

// Dia da semana no padrão do JavaScript: 0 = domingo.
type Shift = { open: number; close: number } // horas, fechando às 24 = meia-noite
export const hours: { day: number; name: string; shift: Shift | null }[] = [
  { day: 1, name: 'Segunda', shift: null },
  { day: 2, name: 'Terça', shift: { open: 18, close: 23 } },
  { day: 3, name: 'Quarta', shift: { open: 18, close: 23 } },
  { day: 4, name: 'Quinta', shift: { open: 18, close: 23 } },
  { day: 5, name: 'Sexta', shift: { open: 18, close: 24 } },
  { day: 6, name: 'Sábado', shift: { open: 18, close: 24 } },
  { day: 0, name: 'Domingo', shift: { open: 12, close: 22 } },
]

export type Neighborhood = { id: string; name: string; fee: number; time: string }

export const neighborhoods: Neighborhood[] = [
  { id: 'gergelim', name: 'Vila Gergelim', fee: 490, time: '25–35 min' },
  { id: 'picles', name: 'Jardim dos Picles', fee: 690, time: '30–40 min' },
  { id: 'brasa', name: 'Alto da Brasa', fee: 890, time: '35–50 min' },
  { id: 'mostarda', name: 'Parque Mostarda', fee: 990, time: '40–55 min' },
]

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
