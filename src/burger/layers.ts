import {
  donenessOptions,
  findBun,
  findCheese,
  findMeat,
  findSauce,
  findTopping,
  meatColor,
  type StepId,
  type ToppingId,
} from '../data/ingredients'
import { effectiveDoneness, type BurgerConfig } from './config'

export type LayerKind =
  | 'bun-bottom'
  | 'patty'
  | 'cheese'
  | 'lettuce'
  | 'tomato'
  | 'onion'
  | 'pickles'
  | 'bacon'
  | 'egg'
  | 'rings'
  | 'jalapeno'
  | 'corn'
  | 'sauce'
  | 'bun-top'

// Uma camada do hambúrguer, de baixo para cima. O id é estável: a mesma camada
// mantém o id quando outras entram ou saem, e é isso que permite animar só o que mudou.
export type Layer = {
  id: string
  kind: LayerKind
  variant: string
  name: string
  color: string
  height: number
  step: StepId
  patty?: number
  under?: string // queijo: a carne embaixo, para derreter acompanhando o formato dela
}

// Altura de cada camada, em unidades do 3D (o pão tem raio 1).
export const LAYER_HEIGHT: Record<LayerKind, number> = {
  'bun-bottom': 0.42,
  patty: 0.34,
  cheese: 0.045,
  lettuce: 0.13,
  tomato: 0.12,
  onion: 0.07,
  pickles: 0.06,
  bacon: 0.1,
  egg: 0.13,
  rings: 0.16,
  jalapeno: 0.06,
  corn: 0.09,
  sauce: 0.04,
  'bun-top': 0.74,
}

// O pão de xis é prensado: mais baixo e mais largo que os outros.
export const PRESSED = { wide: 1.07, top: 0.56, bottom: 0.7 }
export const isPressed = (variant: string) => variant.split(':')[0] === 'xis'

export function layerHeight(kind: LayerKind, variant: string) {
  const press = isPressed(variant) ? (kind === 'bun-top' ? PRESSED.top : kind === 'bun-bottom' ? PRESSED.bottom : 1) : 1
  return LAYER_HEIGHT[kind] * press
}

const toppingKind: Record<ToppingId, LayerKind> = {
  alface: 'lettuce',
  tomate: 'tomato',
  cebola: 'onion',
  picles: 'pickles',
  bacon: 'bacon',
  ovo: 'egg',
  onion: 'rings',
  jalapeno: 'jalapeno',
  milho: 'corn',
}

type Options = { withTop?: boolean }

export function layersOf(config: BurgerConfig, { withTop = false }: Options = {}): Layer[] {
  const layers: Layer[] = []
  const add = (layer: Omit<Layer, 'height'>) => layers.push({ ...layer, height: layerHeight(layer.kind, layer.variant) })
  const bun = findBun(config.bun)
  const meat = findMeat(config.meat)

  if (bun) {
    add({
      id: 'bun-bottom',
      kind: 'bun-bottom',
      // selado na manteiga muda a cor do miolo, que é a parte que aparece
      variant: config.toasted ? `${bun.id}:tostado` : bun.id,
      name: config.toasted ? `${bun.short} selado na manteiga (base)` : `${bun.short} (base)`,
      color: bun.color,
      step: 'pao',
    })
  }

  const doneness = effectiveDoneness(config)
  const pattyCount = meat ? config.patties : 0
  const pointName = donenessOptions.find((option) => option.id === doneness)!.name.toLowerCase()
  for (let i = 0; i < pattyCount; i++) {
    add({
      id: `patty-${i}`,
      kind: 'patty',
      variant: `${meat!.id}:${doneness}`,
      name: meat!.hasDoneness ? `${meat!.name} · ${pointName}` : meat!.name,
      color: meatColor(meat!.id, doneness),
      step: 'carne',
      patty: i,
    })
    for (const id of config.cheeses) {
      const cheese = findCheese(id)
      add({ id: `cheese-${id}-${i}`, kind: 'cheese', variant: id, name: cheese.name, color: cheese.color, step: 'queijo', patty: i, under: meat!.id })
    }
  }

  // Sem carne ainda, o queijo escolhido aparece sozinho sobre o pão.
  if (!pattyCount) {
    for (const id of config.cheeses) {
      const cheese = findCheese(id)
      add({ id: `cheese-${id}-0`, kind: 'cheese', variant: id, name: cheese.name, color: cheese.color, step: 'queijo', patty: 0 })
    }
  }

  const seen: Partial<Record<ToppingId, number>> = {}
  for (const id of config.toppings) {
    const n = seen[id] ?? 0
    seen[id] = n + 1
    const topping = findTopping(id)
    add({
      id: `${id}-${n}`,
      kind: toppingKind[id],
      variant: id,
      name: topping.max > 1 ? `${topping.name} (${n + 1}ª porção)` : topping.name,
      color: topping.color,
      step: 'extras',
    })
  }

  for (const id of config.sauces) {
    const sauce = findSauce(id)
    add({ id: `sauce-${id}`, kind: 'sauce', variant: id, name: sauce.name, color: sauce.color, step: 'molhos' })
  }

  if (bun && withTop) {
    add({
      id: 'bun-top',
      kind: 'bun-top',
      // a bandeirinha vai espetada no pão de cima
      variant: config.flag ? `${bun.id}:bandeira` : bun.id,
      name: `${bun.short} (topo)`,
      color: bun.color,
      step: 'final',
    })
  }
  return layers
}

export const stackHeight = (layers: Layer[]) => layers.reduce((sum, layer) => sum + layer.height, 0)
