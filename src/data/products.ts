// Acompanhamentos, bebidas e sobremesas. Nomes, descrições e preços fictícios;
// nenhuma marca real (o refrigerante é só "de cola", "guaraná" ou "limão").

import { house } from '../house'

export type ProductArtKind =
  | 'fries'
  | 'wedges'
  | 'rings'
  | 'cassava'
  | 'nuggets'
  | 'can'
  | 'lemonade'
  | 'tea'
  | 'water'
  | 'shake'
  | 'brownie'

export type Category = 'acompanhamentos' | 'bebidas' | 'sobremesas'

export type Choice = { id: string; name: string; price: number }

export type SimpleProduct = {
  id: string
  category: Category
  name: string
  description: string
  art: ProductArtKind
  option: { label: string; choices: Choice[] } // a primeira escolha é a padrão
  tags?: string[]
}

const single = (price: number, name = 'Porção'): SimpleProduct['option'] => ({
  label: 'Porção',
  choices: [{ id: 'unica', name, price }],
})

const defaults: SimpleProduct[] = [
  {
    id: 'batata-palito',
    category: 'acompanhamentos',
    name: 'Batata frita palito',
    description: 'Crocante por fora, macia por dentro, com sal grosso e páprica.',
    art: 'fries',
    option: {
      label: 'Tamanho',
      choices: [
        { id: 'p', name: 'Pequena', price: 1200 },
        { id: 'm', name: 'Média', price: 1600 },
        { id: 'g', name: 'Grande', price: 2000 },
      ],
    },
    tags: ['Mais pedida'],
  },
  {
    id: 'batata-rustica',
    category: 'acompanhamentos',
    name: 'Batata rústica',
    description: 'Gomos com casca, alecrim e alho assado.',
    art: 'wedges',
    option: single(1900),
  },
  {
    id: 'onion-rings',
    category: 'acompanhamentos',
    name: 'Porção de onion rings',
    description: 'Oito anéis de cebola empanados, com barbecue defumado.',
    art: 'rings',
    option: single(2200),
  },
  {
    id: 'mandioca',
    category: 'acompanhamentos',
    name: 'Mandioca frita',
    description: 'Com queijo ralado por cima e maionese de alho para molhar.',
    art: 'cassava',
    option: single(2100),
    tags: ['Vegetariana'],
  },
  {
    id: 'nuggets',
    category: 'acompanhamentos',
    name: 'Nuggets de frango',
    description: 'Dez unidades empanadas na panko, com ketchup da casa.',
    art: 'nuggets',
    option: {
      label: 'Quantidade',
      choices: [
        { id: '6', name: '6 unidades', price: 1700 },
        { id: '10', name: '10 unidades', price: 2400 },
      ],
    },
  },
  {
    id: 'refrigerante',
    category: 'bebidas',
    name: 'Refrigerante lata',
    description: 'Lata de 350 ml, bem gelada.',
    art: 'can',
    option: {
      label: 'Sabor',
      choices: [
        { id: 'cola', name: 'Cola', price: 700 },
        { id: 'guarana', name: 'Guaraná', price: 700 },
        { id: 'limao', name: 'Limão', price: 700 },
      ],
    },
  },
  {
    id: 'limonada',
    category: 'bebidas',
    name: 'Limonada da casa',
    description: 'Limão espremido na hora, hortelã e gelo. 500 ml.',
    art: 'lemonade',
    option: single(1200, 'Copo de 500 ml'),
    tags: ['Feita na hora'],
  },
  {
    id: 'cha-gelado',
    category: 'bebidas',
    name: 'Chá gelado de pêssego',
    description: 'Chá preto gelado com pêssego. 500 ml.',
    art: 'tea',
    option: single(1100, 'Copo de 500 ml'),
  },
  {
    id: 'agua',
    category: 'bebidas',
    name: 'Água mineral',
    description: 'Garrafa de 500 ml.',
    art: 'water',
    option: {
      label: 'Tipo',
      choices: [
        { id: 'sem-gas', name: 'Sem gás', price: 500 },
        { id: 'com-gas', name: 'Com gás', price: 550 },
      ],
    },
  },
  {
    id: 'milkshake',
    category: 'sobremesas',
    name: 'Milkshake de doce de leite',
    description: 'Sorvete de creme batido com doce de leite e chantili. 400 ml.',
    art: 'shake',
    option: single(2200, 'Copo de 400 ml'),
    tags: ['Doce'],
  },
  {
    id: 'brownie',
    category: 'sobremesas',
    name: 'Brownie com sorvete',
    description: 'Brownie quentinho de chocolate meio amargo com uma bola de creme.',
    art: 'brownie',
    option: single(1800),
  },
]

export const products = house.products ?? defaults

export const categoryNames: Record<Category, string> = {
  acompanhamentos: 'Acompanhamentos',
  bebidas: 'Bebidas',
  sobremesas: 'Sobremesas',
}

export const findProduct = (id: string) => products.find((product) => product.id === id)
export const fromPrice = (product: SimpleProduct) => Math.min(...product.option.choices.map((choice) => choice.price))
