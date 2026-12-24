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
  | 'cover' // fundo da capa; sem ela, usa a mostarda
  | 'coverInk'
  | 'coverButton'
  | 'coverButtonInk'

export type Brand =
  | { kind: 'empilha' }
  // nome escrito com a fonte do site e um selo de hambúrguer nas cores da casa
  | { kind: 'texto'; text: string; badge?: 'redondo' | 'quadrado'; colors?: Partial<MarkColors> }

// Taxa null = a casa confirma na conversa.
export type Neighborhood = { id: string; name: string; fee: number | null; time: string }

// Para onde vai o pedido: lugar nenhum (simulado) ou o WhatsApp da casa, com DDI e DDD.
export type OrderChannel = { kind: 'simulado' } | { kind: 'whatsapp'; phone: string }

// Um dia pode ter vários turnos (almoço e janta). Horários como '18:30'; fechar às '00:00' é
// meia-noite, e um fechamento menor que a abertura ('01:30') já é madrugada do dia seguinte.
export type Shift = [open: string, close: string]
export type HouseDay = { day: number; name: string; shifts: Shift[] } // 0 = domingo, sem turno = fechado

// Burger da casa. A receita usa só o que muda em relação ao hambúrguer vazio.
export type HouseBurger = {
  id: string
  name: string
  description: string
  tags?: string[]
  recipe: Partial<BurgerConfig>
  // preço do cardápio da casa. Sem ele, o preço é a soma dos ingredientes.
  price?: number
  // o que vai no burger mas o montador não desenha ("cebola caramelizada")
  extras?: string[]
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
  // jeito dos cartões e botões: adesivo (contorno e sombra dura), reto (cantos secos) ou
  // suave (sem contorno, sombra difusa)
  shape?: 'adesivo' | 'reto' | 'suave'
  wall?: string // cor dos azulejos no 3D
  dish?: 'burger' | 'xis' // como a casa chama o lanche nos botões e títulos

  order: OrderChannel
  // proposta para um restaurante que ainda não contratou: mostra o aviso no topo, pede aos
  // buscadores para não listar o site e tira o número da casa do botão do WhatsApp
  demo?: boolean

  street: string
  district: string
  city: string
  addressNote: string
  mapUrl?: string // sem ele, a página da casa mostra o mapa ilustrado
  pickupTime: string
  hours: HouseDay[]
  closedOn?: string[] // dias fechados fora do normal, como '2026-12-25'
  hoursNote?: string
  neighborhoods: Neighborhood[]
  neighborhoodsNote?: string

  cover: { title: string; text: string; burger?: Partial<BurgerConfig> }
  story: string
  about: { title: string; text: string }
  footer: string

  menuNote?: string // aviso acima dos lanches da casa
  builder?: BuilderMenu
  burgers?: HouseBurger[]
  products?: SimpleProduct[]
}
