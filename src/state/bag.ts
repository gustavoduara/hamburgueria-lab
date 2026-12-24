import { sanitizeBurger, type BurgerConfig } from '../burger/config'
import { describeBurger } from '../burger/describe'
import { burgerPrice } from '../burger/pricing'
import { findProduct } from '../data/products'
import { findReadyBurger } from '../data/readyBurgers'
import { capital, dish, storageKey } from '../house'
import { readJSON, writeJSON } from '../lib/storage'
import { createStore, newId, useStore } from './store'

// Sacola salva no navegador (só itens e quantidades, nada pessoal).
export type BagItem =
  | { key: string; kind: 'burger'; config: BurgerConfig; base?: string; qty: number }
  | { key: string; kind: 'product'; productId: string; choiceId: string; qty: number }

const KEY = storageKey('sacola:v1')
const MAX_QTY = 10

function load(): BagItem[] {
  const raw = readJSON<unknown[]>('local', KEY)
  if (!Array.isArray(raw)) return []
  const items: BagItem[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    const qty = Math.min(MAX_QTY, Math.max(1, Math.round(Number(item.qty) || 1)))
    const key = typeof item.key === 'string' ? item.key : newId()
    if (item.kind === 'burger') {
      const config = sanitizeBurger(item.config)
      if (config?.bun && config.meat) {
        items.push({ key, kind: 'burger', config, base: findReadyBurger(item.base as string)?.id, qty })
      }
    } else if (item.kind === 'product') {
      const product = findProduct(String(item.productId))
      const choice = product?.option.choices.find((c) => c.id === item.choiceId)
      if (product && choice) items.push({ key, kind: 'product', productId: product.id, choiceId: choice.id, qty })
    }
  }
  return items
}

export const bag = createStore<BagItem[]>(load())
bag.subscribe(() => writeJSON('local', KEY, bag.get()))

export const useBag = () => useStore(bag)

const sameBurger = (a: BurgerConfig, b: BurgerConfig) => JSON.stringify(a) === JSON.stringify(b)

export function addBurger(config: BurgerConfig, qty = 1, base?: string) {
  bag.set((items) => {
    const twin = items.find((item) => item.kind === 'burger' && sameBurger(item.config, config) && item.base === base)
    if (twin) return items.map((item) => (item === twin ? { ...item, qty: Math.min(MAX_QTY, item.qty + qty) } : item))
    return [...items, { key: newId(), kind: 'burger', config, base, qty }]
  })
}

export function addProduct(productId: string, choiceId: string, qty = 1) {
  bag.set((items) => {
    const twin = items.find((item) => item.kind === 'product' && item.productId === productId && item.choiceId === choiceId)
    if (twin) return items.map((item) => (item === twin ? { ...item, qty: Math.min(MAX_QTY, item.qty + qty) } : item))
    return [...items, { key: newId(), kind: 'product', productId, choiceId, qty }]
  })
}

export const setQty = (key: string, qty: number) =>
  bag.set((items) => items.map((item) => (item.key === key ? { ...item, qty: Math.min(MAX_QTY, Math.max(1, qty)) } : item)))

export const removeItem = (key: string) => bag.set((items) => items.filter((item) => item.key !== key))
export const clearBag = () => bag.set([])

// ----- informações de cada item -----

export function unitPrice(item: BagItem) {
  if (item.kind === 'burger') return burgerPrice(item.config, findReadyBurger(item.base))
  return findProduct(item.productId)!.option.choices.find((choice) => choice.id === item.choiceId)!.price
}

// Burger da casa do jeito que está no cardápio.
export function isStandard(item: BagItem & { kind: 'burger' }) {
  const base = findReadyBurger(item.base)
  return !!base && sameBurger(base.config, item.config)
}

export function itemName(item: BagItem) {
  if (item.kind === 'product') return findProduct(item.productId)!.name
  const base = findReadyBurger(item.base)
  if (!base) return `${capital(dish)} montado por você`
  return isStandard(item) ? base.name : `${base.name} (personalizado)`
}

export function itemDetails(item: BagItem): string[] {
  if (item.kind === 'burger') return describeBurger(item.config, findReadyBurger(item.base)?.extras)
  const product = findProduct(item.productId)!
  if (product.option.choices.length < 2) return []
  return [`${product.option.label}: ${product.option.choices.find((choice) => choice.id === item.choiceId)!.name}`]
}

export const subtotalOf = (items: BagItem[]) => items.reduce((sum, item) => sum + unitPrice(item) * item.qty, 0)
export const countOf = (items: BagItem[]) => items.reduce((sum, item) => sum + item.qty, 0)
