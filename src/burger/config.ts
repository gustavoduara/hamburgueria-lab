import {
  LIMITS,
  cheeses,
  findMeat,
  sauces,
  toppings,
  wraps,
  buns,
  meats,
  type BunId,
  type CheeseId,
  type Doneness,
  type MeatId,
  type SauceId,
  type StepId,
  type ToppingId,
  type WrapId,
} from '../data/ingredients'

// Tudo o que a pessoa escolheu no montador. A ordem das listas é a ordem de empilhar.
export type BurgerConfig = {
  bun: BunId | null
  meat: MeatId | null
  doneness: Doneness
  patties: number
  cheeses: CheeseId[]
  toppings: ToppingId[]
  sauces: SauceId[]
  toasted: boolean
  wrap: WrapId
  flag: boolean
}

export const emptyBurger: BurgerConfig = {
  bun: null,
  meat: null,
  doneness: 'ponto',
  patties: 1,
  cheeses: [],
  toppings: [],
  sauces: [],
  toasted: false,
  wrap: 'kraft',
  flag: false,
}

export const countOf = <T,>(list: readonly T[], item: T) => list.filter((entry) => entry === item).length

// Carne sem escolha de ponto sai sempre igual: bem passada, ou no ponto que a casa definiu.
export function effectiveDoneness(config: BurgerConfig): Doneness {
  const meat = findMeat(config.meat)
  return meat && !meat.hasDoneness ? (meat.fixedDoneness ?? 'bem') : config.doneness
}

// Cada queijo escolhido vira uma fatia em cada carne.
export function sliceCount(config: BurgerConfig) {
  return config.meat ? config.patties : 1
}

export function canAddTopping(config: BurgerConfig, id: ToppingId) {
  const topping = toppings.find((item) => item.id === id)
  if (!topping) return false
  return config.toppings.length < LIMITS.toppings && countOf(config.toppings, id) < topping.max
}

// O que ainda falta para o hambúrguer poder ir para a sacola.
export function missingSteps(config: BurgerConfig): StepId[] {
  const missing: StepId[] = []
  if (!config.bun) missing.push('pao')
  if (!config.meat) missing.push('carne')
  return missing
}

export const isComplete = (config: BurgerConfig) => missingSteps(config).length === 0

const has = <T,>(list: readonly { id: T }[], id: unknown): id is T => list.some((item) => item.id === id)

// Confere um hambúrguer vindo do armazenamento do navegador antes de usar.
// Qualquer valor estranho é descartado em vez de quebrar a página.
export function sanitizeBurger(value: unknown): BurgerConfig | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<Record<keyof BurgerConfig, unknown>>
  const list = <T,>(input: unknown, valid: readonly { id: T }[]) =>
    Array.isArray(input) ? input.filter((id): id is T => has(valid, id)) : []

  const config: BurgerConfig = {
    bun: has(buns, raw.bun) ? raw.bun : null,
    meat: has(meats, raw.meat) ? raw.meat : null,
    doneness: raw.doneness === 'mal' || raw.doneness === 'bem' ? raw.doneness : 'ponto',
    patties: Math.min(LIMITS.pattiesMax, Math.max(LIMITS.pattiesMin, Math.round(Number(raw.patties) || 1))),
    cheeses: [...new Set(list(raw.cheeses, cheeses))].slice(0, LIMITS.cheeses),
    toppings: [],
    sauces: [...new Set(list(raw.sauces, sauces))].slice(0, LIMITS.sauces),
    toasted: raw.toasted === true,
    wrap: has(wraps, raw.wrap) ? raw.wrap : 'kraft',
    flag: raw.flag === true,
  }
  for (const id of list(raw.toppings, toppings)) {
    if (canAddTopping(config, id)) config.toppings.push(id)
  }
  return config
}
