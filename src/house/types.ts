import type { BurgerConfig } from '../burger/config'
import type { SimpleProduct } from '../data/products'
import type {
  Bun,
  BunId,
  CheeseId,
  Meat,
  MeatId,
  Option,
  SauceId,
  Topping,
  ToppingId,
} from '../data/ingredients'
import type { MarkColors } from '../brand/marks'

// Tudo o que muda de um restaurante para outro. O resto do site (montador, 3D, sacola e
// finalização) é o mesmo para todos. A casa padrão é a Empilha, em empilha.ts.

export type PaletteName =
  | 'ink'
  | 'inkSoft'
  | 'inkFaint'
  | 'paper'
  | 'paperDeep'
  | 'card'
  | 'mustard'
  | 'mustardSoft'
  | 'mustardDeep'
  | 'ketchup'
  | 'ketchupSoft'
  | 'ketchupDeep'
  | 'pickle'
  | 'pickleSoft'
  | 'bun'

export type Brand =
  | { kind: 'empilha' }
  // nome escrito com a fonte do site e um selo de hambúrguer nas cores da casa
  | { kind: 'texto'; text: string; badge?: 'redondo' | 'quadrado'; colors?: Partial<MarkColors> }

export type Neighborhood = { id: string; name: string; fee: number; time: string }

type Shift = { open: number; close: number } // horas, fechando às 24 = meia-noite
export type HouseDay = { day: number; name: string; shift: Shift | null } // 0 = domingo

// Burger da casa. A receita usa só o que muda em relação ao hambúrguer vazio.
export type HouseBurger = {
  id: string
  name: string
  description: string
  tags?: string[]
  recipe: Partial<BurgerConfig>
}

// Ajustes nos ingredientes do montador: quando a lista existe, só o que está nela aparece,
// na ordem em que foi escrito.
type Adjust<Id extends string, T> = Partial<Record<Id, Partial<Omit<T, 'id'>>>>
export type BuilderMenu = {
  buns?: Adjust<BunId, Bun>
  meats?: Adjust<MeatId, Meat>
  cheeses?: Adjust<CheeseId, Option<CheeseId>>
  toppings?: Adjust<ToppingId, Topping>
  sauces?: Adjust<SauceId, Option<SauceId>>
  toastPrice?: number
}

export type House = {
  id: string // também separa a sacola de uma casa da de outra no navegador
  name: string
  the: string // com artigo, para as frases: "a Empilha"
  tagline: string
  title: string // aba do navegador
  description: string // buscadores e prévia do link
  brand: Brand
  colors?: Partial<Record<PaletteName, string>>
  wall?: string // cor dos azulejos no 3D

  street: string
  district: string
  city: string
  addressNote: string
  mapUrl?: string // sem ele, a página da casa mostra o mapa ilustrado
  pickupTime: string
  hours: HouseDay[]
  hoursNote?: string
  neighborhoods: Neighborhood[]
  neighborhoodsNote?: string

  cover: { title: string; text: string; burger?: Partial<BurgerConfig> }
  story: string
  about: { title: string; text: string }
  footer: string

  builder?: BuilderMenu
  burgers?: HouseBurger[]
  products?: SimpleProduct[]
}
