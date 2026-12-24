import {
  donenessOptions,
  findBun,
  findCheese,
  findMeat,
  findSauce,
  findTopping,
  wraps,
  type ToppingId,
} from '../data/ingredients'
import { countOf, effectiveDoneness, type BurgerConfig } from './config'

// Resumo em frases curtas, usado na sacola, na finalização e na confirmação.
export function describeBurger(config: BurgerConfig, more: string[] = []): string[] {
  const lines: string[] = []
  const bun = findBun(config.bun)
  const meat = findMeat(config.meat)
  if (bun) lines.push(config.toasted ? `${bun.name}, selado na manteiga` : bun.name)
  if (meat) {
    const count = config.patties > 1 ? `${config.patties}x ` : ''
    const point = meat.hasDoneness
      ? `, ${donenessOptions.find((option) => option.id === effectiveDoneness(config))!.name.toLowerCase()}`
      : ''
    lines.push(`${count}${meat.name} ${meat.weight}${point}`)
  }
  if (config.cheeses.length) lines.push(config.cheeses.map((id) => findCheese(id).name).join(' e '))
  const unique = [...new Set(config.toppings)] as ToppingId[]
  if (unique.length) {
    lines.push(
      unique
        .map((id) => {
          const count = countOf(config.toppings, id)
          return count > 1 ? `${findTopping(id).name} (${count}x)` : findTopping(id).name
        })
        .join(', '),
    )
  }
  if (config.sauces.length) lines.push(config.sauces.map((id) => findSauce(id).name).join(' e '))
  if (more.length) lines.push(`Leva também: ${more.join(', ').toLowerCase()}`)
  const extras = [wraps.find((wrap) => wrap.id === config.wrap)!.name]
  if (config.flag) extras.push('bandeirinha')
  lines.push(`Embrulho: ${extras.join(', ')}`)
  return lines
}
