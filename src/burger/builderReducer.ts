import {
  LIMITS,
  type BunId,
  type CheeseId,
  type Doneness,
  type MeatId,
  type SauceId,
  type ToppingId,
  type WrapId,
} from '../data/ingredients'
import { canAddTopping, emptyBurger, type BurgerConfig } from './config'

export type BuilderAction =
  | { type: 'bun'; id: BunId }
  | { type: 'meat'; id: MeatId }
  | { type: 'doneness'; value: Doneness }
  | { type: 'patties'; value: number }
  | { type: 'cheese'; id: CheeseId }
  | { type: 'topping-add'; id: ToppingId }
  | { type: 'topping-remove'; id: ToppingId }
  | { type: 'sauce'; id: SauceId }
  | { type: 'toast'; value: boolean }
  | { type: 'wrap'; id: WrapId }
  | { type: 'flag'; value: boolean }
  | { type: 'load'; config: BurgerConfig }
  | { type: 'reset' }

const toggle = <T,>(list: T[], item: T, max: number) =>
  list.includes(item) ? list.filter((entry) => entry !== item) : list.length >= max ? list : [...list, item]

// Todas as regras de limite passam por aqui: a interface avisa, mas quem garante é o redutor.
export function builderReducer(state: BurgerConfig, action: BuilderAction): BurgerConfig {
  switch (action.type) {
    case 'bun':
      return { ...state, bun: action.id }
    case 'meat':
      return { ...state, meat: action.id }
    case 'doneness':
      return { ...state, doneness: action.value }
    case 'patties': {
      const patties = Math.min(LIMITS.pattiesMax, Math.max(LIMITS.pattiesMin, action.value))
      return { ...state, patties }
    }
    case 'cheese':
      return { ...state, cheeses: toggle(state.cheeses, action.id, LIMITS.cheeses) }
    case 'topping-add':
      return canAddTopping(state, action.id) ? { ...state, toppings: [...state.toppings, action.id] } : state
    case 'topping-remove': {
      // Tira a última porção daquele item; as outras ficam onde estão na pilha.
      const index = state.toppings.lastIndexOf(action.id)
      if (index < 0) return state
      return { ...state, toppings: state.toppings.filter((_, i) => i !== index) }
    }
    case 'sauce':
      return { ...state, sauces: toggle(state.sauces, action.id, LIMITS.sauces) }
    case 'toast':
      return { ...state, toasted: action.value }
    case 'wrap':
      return { ...state, wrap: action.id }
    case 'flag':
      return { ...state, flag: action.value }
    case 'load':
      return action.config
    case 'reset':
      return emptyBurger
  }
}
