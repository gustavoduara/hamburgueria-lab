import {
  TOAST_PRICE,
  findBun,
  findCheese,
  findMeat,
  findSauce,
  findTopping,
  type StepId,
} from '../data/ingredients'
import { sliceCount, type BurgerConfig } from './config'

export type PriceBreakdown = Record<StepId, number> & { total: number }

// Preço de cada etapa e o total. A mesma conta serve para o montador, a sacola e o pedido.
export function priceOf(config: BurgerConfig): PriceBreakdown {
  const meat = findMeat(config.meat)
  const slices = sliceCount(config)
  const parts: Record<StepId, number> = {
    pao: findBun(config.bun)?.price ?? 0,
    carne: meat ? meat.price * config.patties : 0,
    queijo: config.cheeses.reduce((sum, id) => sum + findCheese(id).price * slices, 0),
    extras: config.toppings.reduce((sum, id) => sum + findTopping(id).price, 0),
    molhos: config.sauces.reduce((sum, id) => sum + findSauce(id).price, 0),
    final: config.toasted ? TOAST_PRICE : 0,
  }
  const total = Object.values(parts).reduce((sum, value) => sum + value, 0)
  return { ...parts, total }
}

type Priced = { price?: number; config: BurgerConfig }

// Valor cobrado. Burger da casa com preço de cardápio: vale o preço dele, mais ou menos a
// diferença do que a pessoa trocou.
export function burgerPrice(config: BurgerConfig, base?: Priced) {
  const own = priceOf(config).total
  return base?.price === undefined ? own : Math.max(0, base.price + own - priceOf(base.config).total)
}

// O que mudou em cada etapa em relação ao burger da casa.
export function priceChanges(config: BurgerConfig, base: Priced): PriceBreakdown {
  const now = priceOf(config)
  const before = priceOf(base.config)
  return Object.fromEntries(Object.entries(now).map(([key, value]) => [key, value - before[key as keyof PriceBreakdown]])) as PriceBreakdown
}
