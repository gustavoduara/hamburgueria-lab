import { emptyBurger, type BurgerConfig } from '../burger/config'
import { house } from '../house'
import type { HouseBurger } from '../house/types'

// Burgers da casa: receitas prontas feitas com os mesmos ingredientes do montador,
// então o preço sai da mesma conta e dá para personalizar qualquer um.
export type ReadyBurger = Omit<HouseBurger, 'recipe' | 'tags'> & { tags: string[]; config: BurgerConfig }

const defaults: HouseBurger[] = [
  {
    id: 'classico-da-chapa',
    name: 'Clássico da Chapa',
    description: 'O de sempre, bem feito: blend no ponto, queijo prato, salada completa, ketchup e mostarda.',
    tags: ['Mais pedido'],
    recipe: {
      bun: 'brioche',
      meat: 'blend',
      cheeses: ['prato'],
      toppings: ['alface', 'tomate', 'cebola', 'picles'],
      sauces: ['ketchup', 'mostarda'],
    },
  },
  {
    id: 'duplo-derretido',
    name: 'Duplo Derretido',
    description: 'Duas carnes, cheddar escorrendo em cada uma, bacon e maionese de alho.',
    tags: ['Muito queijo'],
    recipe: {
      bun: 'brioche',
      meat: 'blend',
      patties: 2,
      cheeses: ['cheddar'],
      toppings: ['bacon'],
      sauces: ['maionese'],
      flag: true,
    },
  },
  {
    id: 'costela-na-brasa',
    name: 'Costela na Brasa',
    description: 'Costela suculenta, provolone gratinado, onion rings e barbecue defumado no pão australiano.',
    tags: ['Defumado'],
    recipe: {
      bun: 'australiano',
      meat: 'costela',
      cheeses: ['provolone'],
      toppings: ['onion', 'alface'],
      sauces: ['barbecue'],
    },
  },
  {
    id: 'frango-crocante',
    name: 'Frango Crocante',
    description: 'Sobrecoxa empanada, queijo prato, alface, tomate e maionese verde no pão de batata.',
    tags: ['Crocante'],
    recipe: {
      bun: 'batata',
      meat: 'frango',
      cheeses: ['prato'],
      toppings: ['alface', 'tomate'],
      sauces: ['verde'],
    },
  },
  {
    id: 'horta-na-chapa',
    name: 'Horta na Chapa',
    description: 'Burger vegetal com muçarela, salada completa e maionese verde no pão preto.',
    tags: ['Vegetariano'],
    recipe: {
      bun: 'carvao',
      meat: 'vegetal',
      cheeses: ['mucarela'],
      toppings: ['alface', 'tomate', 'cebola', 'picles'],
      sauces: ['verde'],
    },
  },
  {
    id: 'ovo-na-chapa',
    name: 'Ovo na Chapa',
    description: 'Blend com cheddar, bacon e ovo frito de gema mole. Ketchup da casa para fechar.',
    tags: ['Com ovo'],
    recipe: {
      bun: 'brioche',
      meat: 'blend',
      doneness: 'bem',
      cheeses: ['cheddar'],
      toppings: ['bacon', 'ovo'],
      sauces: ['ketchup'],
      toasted: true,
    },
  },
  {
    id: 'fogo-no-pao',
    name: 'Fogo no Pão',
    description: 'Duas carnes, cheddar, jalapeño, onion rings e barbecue no pão preto. Para quem gosta de ardido.',
    tags: ['Picante'],
    recipe: {
      bun: 'carvao',
      meat: 'blend',
      patties: 2,
      cheeses: ['cheddar'],
      toppings: ['jalapeno', 'onion'],
      sauces: ['barbecue'],
      flag: true,
    },
  },
  {
    id: 'xis-da-serra',
    name: 'Xis da Serra',
    description: 'Pão grande prensado, blend, muçarela, ovo, milho, ervilha, alface e tomate. Come com as duas mãos.',
    tags: ['Do Sul'],
    recipe: {
      bun: 'xis',
      meat: 'blend',
      doneness: 'bem',
      cheeses: ['mucarela'],
      toppings: ['milho', 'ovo', 'tomate', 'alface'],
      sauces: ['maionese'],
      flag: true,
    },
  },
]

export const readyBurgers: ReadyBurger[] = (house.burgers ?? defaults).map(({ recipe, tags = [], ...burger }) => ({
  ...burger,
  tags,
  config: { ...emptyBurger, ...recipe },
}))

export const findReadyBurger = (id: string | undefined) => readyBurgers.find((burger) => burger.id === id)
