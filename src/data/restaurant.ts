import { house } from '../house'
import type { HouseDay, Shift } from '../house/types'

// Dados da casa que as páginas mostram e a situação dela agora.

export const restaurant = house
export const hours = house.hours
export const neighborhoods = house.neighborhoods

// Menor taxa de entrega, quando a casa informa alguma.
const fees = neighborhoods.flatMap((area) => area.fee ?? [])
export const cheapestFee = fees.length ? Math.min(...fees) : null

const DAY = 24 * 60

const minutesOf = (time: string) => {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

// Início e fim em minutos desde a meia-noite do dia em que o turno começa.
function range([open, close]: Shift) {
  const from = minutesOf(open)
  const to = minutesOf(close)
  return { from, to: to <= from ? to + DAY : to }
}

// "18h", "18h30" ou "meia-noite"
function timeLabel(minutes: number) {
  const inDay = minutes % DAY
  if (inDay === 0) return 'meia-noite'
  const minute = inDay % 60
  return `${Math.floor(inDay / 60)}h${minute ? String(minute).padStart(2, '0') : ''}`
}
const atTime = (minutes: number) => (minutes % DAY === 0 ? 'à meia-noite' : `às ${timeLabel(minutes)}`)

export const dayLabel = (entry: HouseDay) =>
  entry.shifts
    .map((shift) => {
      const { from, to } = range(shift)
      return `${timeLabel(from)} às ${timeLabel(to)}`
    })
    .join(' · ') || 'Fechado'

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// Data e hora na cidade da casa, mesmo que o aparelho esteja em outro fuso.
export function houseNow(date = new Date()) {
  const part = Object.fromEntries(clock.formatToParts(date).map(({ type, value }) => [type, value]))
  const midnight = Date.UTC(Number(part.year), Number(part.month) - 1, Number(part.day))
  return { midnight, day: new Date(midnight).getUTCDay(), minutes: Number(part.hour) * 60 + Number(part.minute) }
}

// Turnos do dia que fica "offset" dias depois de hoje, já sem os dias de folga.
function shiftsOn(midnight: number, offset: number) {
  const date = new Date(midnight + offset * DAY * 60_000)
  if (house.closedOn?.includes(date.toISOString().slice(0, 10))) return []
  return (hours.find((entry) => entry.day === date.getUTCDay())?.shifts ?? []).map(range)
}

export function openStatus(date = new Date()) {
  const { midnight, minutes } = houseNow(date)
  // o turno de ontem pode ter passado da meia-noite
  const running = [...shiftsOn(midnight, -1).map(({ from, to }) => ({ from: from - DAY, to: to - DAY })), ...shiftsOn(midnight, 0)]
  const current = running.find(({ from, to }) => minutes >= from && minutes < to)
  if (current) return { open: true, text: `Aberto agora · fecha ${atTime(current.to)}` }

  for (let offset = 0; offset <= 14; offset++) {
    const next = shiftsOn(midnight, offset).find(({ from }) => offset > 0 || from > minutes)
    if (!next) continue
    const weekday = hours.find((entry) => entry.day === new Date(midnight + offset * DAY * 60_000).getUTCDay())!.name.toLowerCase()
    const when = offset === 0 ? 'hoje' : offset === 1 ? 'amanhã' : weekday
    return { open: false, text: `Fechado agora · abre ${when} ${atTime(next.from)}` }
  }
  return { open: false, text: 'Fechado agora' }
}
