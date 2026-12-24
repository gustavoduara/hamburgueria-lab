// Cardápio do montador. Preços em centavos para as contas fecharem sem erro de arredondamento.
// Ingredientes e valores padrão são os da Empilha (fictícios); cada casa pode trocar nomes e
// preços e esconder o que não usa.
import { house } from '../house'

export type StepId = 'pao' | 'carne' | 'queijo' | 'extras' | 'molhos' | 'final'

export type BunId = 'brioche' | 'australiano' | 'carvao' | 'batata' | 'xis'
export type MeatId = 'blend' | 'costela' | 'frango' | 'vegetal'
export type Doneness = 'mal' | 'ponto' | 'bem'
export type CheeseId = 'cheddar' | 'prato' | 'mucarela' | 'provolone'
export type SaladId = 'alface' | 'tomate' | 'cebola' | 'picles' | 'milho'
export type ExtraId = 'bacon' | 'ovo' | 'onion' | 'jalapeno'
export type ToppingId = SaladId | ExtraId
export type SauceId = 'ketchup' | 'mostarda' | 'maionese' | 'barbecue' | 'verde'
export type WrapId = 'kraft' | 'xadrez'

export type Option<Id extends string> = {
  id: Id
  name: string
  description: string
  price: number
  color: string
}

export type Bun = Option<BunId> & {
  short: string
  crust: string
  crumb: string
  seeds: 'branco' | 'fuba' | null
}
export type Meat = Option<MeatId> & { hasDoneness: boolean; fixedDoneness?: Doneness; note?: string; weight: string }
export type Topping = Option<ToppingId> & { group: 'salada' | 'extra'; max: number }

// Sem ajuste, a lista inteira. Com ajuste, só o que a casa escreveu, na ordem dela.
function adjust<Id extends string, T extends { id: Id }>(all: T[], changes?: Partial<Record<Id, Partial<Omit<T, 'id'>>>>): T[] {
  if (!changes) return all
  return (Object.keys(changes) as Id[]).map((id) => ({ ...all.find((item) => item.id === id)!, ...changes[id] }))
}

const allBuns: Bun[] = [
  {
    id: 'brioche',
    name: 'Brioche com gergelim',
    short: 'Pão brioche',
    description: 'Macio, amanteigado e brilhante, coberto de gergelim.',
    price: 600,
    color: '#e39a3b',
    crust: '#d9862c',
    crumb: '#f6dfae',
    seeds: 'branco',
  },
  {
    id: 'australiano',
    name: 'Australiano',
    short: 'Pão australiano',
    description: 'Escuro, levemente adocicado, com fubá por cima.',
    price: 700,
    color: '#6b3a1f',
    crust: '#5d321c',
    crumb: '#c99a6e',
    seeds: 'fuba',
  },
  {
    id: 'carvao',
    name: 'Pão preto',
    short: 'Pão preto',
    description: 'Feito com carvão vegetal e gergelim branco. Sabor suave, visual marcante.',
    price: 800,
    color: '#2f2a27',
    crust: '#2a2523',
    crumb: '#5a514b',
    seeds: 'branco',
  },
  {
    id: 'batata',
    name: 'Pão de batata',
    short: 'Pão de batata',
    description: 'Fofinho e amarelinho, sem cobertura.',
    price: 650,
    color: '#f0bf55',
    crust: '#e9ad3f',
    crumb: '#fbe7b4',
    seeds: null,
  },
  {
    id: 'xis',
    name: 'Pão de xis',
    short: 'Pão de xis',
    description: 'Grande, macio e prensado na chapa, como nas lancherias do Sul.',
    price: 600,
    color: '#dda75f',
    crust: '#d49a50',
    crumb: '#f9ebca',
    seeds: null,
  },
]

export const buns = adjust(allBuns, house.builder?.buns)

const allMeats: Meat[] = [
  {
    id: 'blend',
    name: 'Blend bovino',
    weight: '150 g',
    description: 'Acém e peito moídos na casa, selados na chapa.',
    price: 1400,
    color: '#6e3b23',
    hasDoneness: true,
  },
  {
    id: 'costela',
    name: 'Costela',
    weight: '150 g',
    description: 'Mais suculenta, com a gordura na medida.',
    price: 1700,
    color: '#5a2d1b',
    hasDoneness: true,
  },
  {
    id: 'frango',
    name: 'Frango crocante',
    weight: '130 g',
    description: 'Sobrecoxa empanada na farinha panko.',
    price: 1200,
    color: '#d6973f',
    hasDoneness: false,
  },
  {
    id: 'vegetal',
    name: 'Vegetal',
    weight: '130 g',
    description: 'Grão-de-bico, beterraba e cogumelos.',
    price: 1500,
    color: '#7d3a33',
    hasDoneness: false,
  },
]

export const meats = adjust(allMeats, house.builder?.meats)

export const donenessOptions: { id: Doneness; name: string; description: string }[] = [
  { id: 'mal', name: 'Mal passado', description: 'Bem rosado por dentro' },
  { id: 'ponto', name: 'Ao ponto', description: 'Rosado só no centro' },
  { id: 'bem', name: 'Bem passado', description: 'Sem nada rosado' },
]

// Cor da carne pronta, que muda com o ponto.
export function meatColor(meat: MeatId, doneness: Doneness) {
  const tones: Record<MeatId, Record<Doneness, string>> = {
    blend: { mal: '#83412b', ponto: '#6e3b23', bem: '#51301d' },
    costela: { mal: '#6a3020', ponto: '#5a2d1b', bem: '#432214' },
    frango: { mal: '#d6973f', ponto: '#d6973f', bem: '#d6973f' },
    vegetal: { mal: '#7d3a33', ponto: '#7d3a33', bem: '#7d3a33' },
  }
  return tones[meat][doneness]
}

const allCheeses: Option<CheeseId>[] = [
  { id: 'cheddar', name: 'Cheddar', description: 'Laranja, cremoso e bem derretido.', price: 400, color: '#f59b1d' },
  { id: 'prato', name: 'Prato', description: 'O clássico da lanchonete.', price: 300, color: '#f7cf4f' },
  { id: 'mucarela', name: 'Muçarela', description: 'Suave e com aquela puxadinha.', price: 350, color: '#f6efd9' },
  { id: 'provolone', name: 'Provolone', description: 'Levemente defumado, gratinado na chapa.', price: 450, color: '#eed493' },
]

export const cheeses = adjust(allCheeses, house.builder?.cheeses)

const allToppings: Topping[] = [
  { id: 'alface', group: 'salada', max: 1, name: 'Alface crespa', description: 'Folhas frescas e crocantes.', price: 100, color: '#6fae3a' },
  { id: 'tomate', group: 'salada', max: 1, name: 'Tomate', description: 'Três rodelas maduras.', price: 150, color: '#e2412d' },
  { id: 'cebola', group: 'salada', max: 1, name: 'Cebola roxa', description: 'Anéis finos e crocantes.', price: 100, color: '#8e3b7a' },
  { id: 'picles', group: 'salada', max: 1, name: 'Picles', description: 'Pepino em conserva da casa.', price: 200, color: '#8aa53a' },
  { id: 'milho', group: 'salada', max: 1, name: 'Milho e ervilha', description: 'Os dois juntos, como manda o xis.', price: 200, color: '#f2c230' },
  { id: 'bacon', group: 'extra', max: 2, name: 'Bacon', description: 'Duas fatias onduladas e crocantes.', price: 500, color: '#b5452e' },
  { id: 'ovo', group: 'extra', max: 1, name: 'Ovo frito', description: 'Gema mole, borda rendada.', price: 350, color: '#ffd34d' },
  { id: 'onion', group: 'extra', max: 1, name: 'Onion rings', description: 'Anéis de cebola empanados.', price: 500, color: '#d9952f' },
  { id: 'jalapeno', group: 'extra', max: 1, name: 'Jalapeño', description: 'Rodelas de pimenta para quem gosta.', price: 300, color: '#3f7f2a' },
]

export const toppings = adjust(allToppings, house.builder?.toppings)

const allSauces: Option<SauceId>[] = [
  { id: 'ketchup', name: 'Ketchup da casa', description: 'Tomate assado e um toque de cravo.', price: 0, color: '#c4231a' },
  { id: 'mostarda', name: 'Mostarda amarela', description: 'Clássica e bem azedinha.', price: 0, color: '#f2bd1d' },
  { id: 'maionese', name: 'Maionese de alho', description: 'Alho assado e limão.', price: 250, color: '#f7eed6' },
  { id: 'barbecue', name: 'Barbecue defumado', description: 'Encorpado, com melado de cana.', price: 250, color: '#5b2314' },
  { id: 'verde', name: 'Maionese verde', description: 'Salsinha, cebolinha e coentro.', price: 300, color: '#93bf52' },
]

export const sauces = adjust(allSauces, house.builder?.sauces)

export const TOAST_PRICE = house.builder?.toastPrice ?? 150

export const wraps: { id: WrapId; name: string; description: string }[] = [
  { id: 'kraft', name: 'Papel kraft', description: 'O embrulho clássico da casa.' },
  { id: 'xadrez', name: 'Xadrez vermelho', description: 'Para quem gosta de lanchonete raiz.' },
]

// Limites de cada etapa. A interface mostra e respeita estes números.
// "bacon até 2": o que pode ir em mais de uma porção
const repeatable = toppings.filter((topping) => topping.max > 1).map((topping) => `${topping.name.toLowerCase()} até ${topping.max}`)

export const LIMITS = {
  pattiesMin: 1,
  pattiesMax: 3,
  cheeses: 2,
  toppings: 6,
  sauces: 2,
} as const

export type StepInfo = { id: StepId; title: string; short: string; rule: string; required: boolean }

export const steps: StepInfo[] = [
  { id: 'pao', title: 'Pão', short: 'Pão', rule: 'Escolha 1', required: true },
  { id: 'carne', title: 'Carne', short: 'Carne', rule: `${meats.some((meat) => meat.hasDoneness) ? 'Tipo, ponto' : 'Tipo'} e de 1 a 3 carnes`, required: true },
  { id: 'queijo', title: 'Queijo', short: 'Queijo', rule: 'Até 2 · uma fatia de cada em cada carne', required: false },
  { id: 'extras', title: 'Saladas e extras', short: 'Saladas', rule: [`Até ${LIMITS.toppings} porções`, ...repeatable].join(' · '), required: false },
  { id: 'molhos', title: 'Molhos', short: 'Molhos', rule: 'Até 2', required: false },
  { id: 'final', title: 'Finalização', short: 'Final', rule: 'Do seu jeito', required: false },
]

export const findBun = (id: BunId | null) => buns.find((bun) => bun.id === id)
export const findMeat = (id: MeatId | null) => meats.find((meat) => meat.id === id)
export const findCheese = (id: CheeseId) => cheeses.find((cheese) => cheese.id === id)!
export const findTopping = (id: ToppingId) => toppings.find((topping) => topping.id === id)!
export const findSauce = (id: SauceId) => sauces.find((sauce) => sauce.id === id)!
