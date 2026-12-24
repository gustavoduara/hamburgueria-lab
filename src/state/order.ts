import { sanitizeBurger, type BurgerConfig } from '../burger/config'
import { findProduct, type ProductArtKind } from '../data/products'
import { storageKey } from '../house'
import type { Neighborhood } from '../house/types'
import { readJSON, writeJSON } from '../lib/storage'
import { isStandard, itemDetails, itemName, subtotalOf, unitPrice, type BagItem } from './bag'
import { createStore, useStore } from './store'

// Último pedido. Fica guardado só nesta aba e sem dado pessoal: o nome e a observação que a
// pessoa digita vivem apenas na memória da página e somem ao recarregar.
export type OrderLine = {
  name: string
  qty: number
  total: number
  details: string[]
  standard: boolean // burger da casa sem mudança: o nome já diz tudo
  art: { kind: 'burger'; config: BurgerConfig } | { kind: 'product'; art: ProductArtKind }
}

export type Order = {
  number: string
  lines: OrderLine[]
  subtotal: number
  fee: number | null // null = a casa confirma
  total: number
  mode: 'entrega' | 'retirada'
  area?: string
  payment: 'pix' | 'na-entrega'
  eta: string
  createdAt: number
}

const KEY = storageKey('pedido')

function load(): Order | null {
  const saved = readJSON<Order>('session', KEY)
  if (!saved || !Array.isArray(saved.lines) || typeof saved.number !== 'string') return null
  // confere os burgers antes de desenhar, caso o armazenamento tenha sido mexido
  const lines = saved.lines.flatMap((line) => {
    if (line.art?.kind === 'burger') {
      const config = sanitizeBurger(line.art.config)
      return config ? [{ ...line, art: { kind: 'burger' as const, config } }] : []
    }
    return line.art?.kind === 'product' ? [line] : []
  })
  return { ...saved, lines }
}

export const lastOrder = createStore<Order | null>(load())
export const useLastOrder = () => useStore(lastOrder)

// Nome e observação ficam só na memória da página.
export type OrderNotes = { name: string; note: string }
let notes: OrderNotes = { name: '', note: '' }
export const getOrderNotes = () => notes

type Details = { mode: Order['mode']; area?: Neighborhood; payment: Order['payment'] } & OrderNotes

export function placeOrder(items: BagItem[], details: Details, pickupTime: string): Order {
  const lines: OrderLine[] = items.map((item) => ({
    name: itemName(item),
    qty: item.qty,
    total: unitPrice(item) * item.qty,
    details: itemDetails(item),
    standard: item.kind === 'burger' && isStandard(item),
    art: item.kind === 'burger' ? { kind: 'burger', config: item.config } : { kind: 'product', art: findProduct(item.productId)!.art },
  }))
  const subtotal = subtotalOf(items)
  const fee = details.mode === 'entrega' ? details.area!.fee : 0
  const order: Order = {
    number: String(100 + Math.floor(Math.random() * 900)),
    lines,
    subtotal,
    fee,
    total: subtotal + (fee ?? 0),
    mode: details.mode,
    area: details.mode === 'entrega' ? details.area?.name : undefined,
    payment: details.payment,
    eta: details.mode === 'entrega' ? (details.area?.time ?? '30–45 min') : pickupTime,
    createdAt: Date.now(),
  }
  notes = { name: details.name.trim().slice(0, 30), note: details.note.trim().slice(0, 200) }
  lastOrder.set(order)
  writeJSON('session', KEY, order)
  return order
}
