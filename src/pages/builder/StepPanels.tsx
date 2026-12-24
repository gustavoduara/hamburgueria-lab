import type { Dispatch } from 'react'
import { dish } from '../../house'
import {
  LIMITS,
  TOAST_PRICE,
  buns,
  cheeses,
  donenessOptions,
  findMeat,
  meatColor,
  meats,
  sauces,
  toppings,
  wraps,
  type StepId,
  type Topping,
} from '../../data/ingredients'
import { canAddTopping, countOf, effectiveDoneness, sliceCount, type BurgerConfig } from '../../burger/config'
import type { BuilderAction } from '../../burger/builderReducer'
import { describeBurger } from '../../burger/describe'
import { burgerPrice, priceChanges, priceOf } from '../../burger/pricing'
import type { ReadyBurger } from '../../data/readyBurgers'
import { LayerArt } from '../../components/art/BurgerArt'
import { changePrice, money, plusPrice } from '../../lib/money'
import { Counter, OptionCard, Segmented, Stepper, sample } from './parts'

const kindOf: Record<Topping['id'], Parameters<typeof sample>[0]> = {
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

// "Sem custo: ketchup da casa e mostarda amarela."
const free = sauces.filter((sauce) => sauce.price === 0).map((sauce) => sauce.name.toLowerCase())
const freeSauces = free.length ? `Sem custo: ${free.join(' e ')}.` : ''

const parts: [StepId, string][] = [
  ['pao', 'Pão'],
  ['carne', 'Carnes'],
  ['queijo', 'Queijos'],
  ['extras', 'Saladas e extras'],
  ['molhos', 'Molhos'],
  ['final', 'Finalização'],
]

type PanelProps = {
  step: StepId
  config: BurgerConfig
  base?: ReadyBurger
  dispatch: Dispatch<BuilderAction>
  notify: (message: string) => void
}

export default function StepPanel({ step, config, base, dispatch, notify }: PanelProps) {
  switch (step) {
    case 'pao':
      return (
        <div className="options">
          {buns.map((bun) => (
            <OptionCard
              key={bun.id}
              role="radio"
              pressed={config.bun === bun.id}
              onClick={() => dispatch({ type: 'bun', id: bun.id })}
              art={<LayerArt layer={sample('bun-top', bun.id, bun.color)} />}
              name={bun.name}
              detail={bun.description}
              price={money(bun.price)}
            />
          ))}
        </div>
      )

    case 'carne': {
      const meat = findMeat(config.meat)
      return (
        <div className="step-groups">
          <fieldset>
            <legend>Tipo</legend>
            <div className="options">
              {meats.map((option) => (
                <OptionCard
                  key={option.id}
                  role="radio"
                  pressed={config.meat === option.id}
                  onClick={() => dispatch({ type: 'meat', id: option.id })}
                  art={<LayerArt layer={sample('patty', `${option.id}:ponto`, meatColor(option.id, 'ponto'))} />}
                  name={`${option.name} ${option.weight}`}
                  detail={option.description}
                  price={`${money(option.price)} cada`}
                />
              ))}
            </div>
          </fieldset>
          {meat?.note && <p className="hint">{meat.note}</p>}
          {meats.some((option) => option.hasDoneness) && <fieldset>
            <legend>Ponto</legend>
            <Segmented
              label="Ponto da carne"
              options={donenessOptions}
              value={effectiveDoneness(config)}
              onChange={(value) => dispatch({ type: 'doneness', value })}
              disabled={meat ? !meat.hasDoneness : false}
            />
            {meat && !meat.hasDoneness && !meat.note && (
              <p className="hint">{meat.name} sai sempre bem passado, por segurança.</p>
            )}
          </fieldset>}
          <fieldset>
            <legend>Quantidade</legend>
            <div className="qty-row">
              <Stepper
                label="quantidade de carnes"
                value={config.patties}
                min={LIMITS.pattiesMin}
                max={LIMITS.pattiesMax}
                onChange={(value) => dispatch({ type: 'patties', value })}
                unit={(value) => (value === 1 ? '1 carne' : `${value} carnes`)}
              />
              <span className="hint">De 1 a 3 carnes{meat ? ` · ${config.patties} x ${money(meat.price)}` : ''}</span>
            </div>
          </fieldset>
        </div>
      )
    }

    case 'queijo': {
      const slices = sliceCount(config)
      const full = config.cheeses.length >= LIMITS.cheeses
      return (
        <div className="step-groups">
          <div className="step-info">
            <Counter value={config.cheeses.length} max={LIMITS.cheeses} label="queijos" />
            <span className="hint">
              {slices > 1 ? `Com ${slices} carnes, cada queijo vira ${slices} fatias.` : 'Uma fatia de cada queijo.'}
            </span>
          </div>
          <div className="options">
            {cheeses.map((cheese) => {
              const on = config.cheeses.includes(cheese.id)
              return (
                <OptionCard
                  key={cheese.id}
                  pressed={on}
                  blocked={!on && full}
                  onClick={() =>
                    !on && full
                      ? notify(`Limite de ${LIMITS.cheeses} queijos. Tire um para trocar.`)
                      : dispatch({ type: 'cheese', id: cheese.id })
                  }
                  art={<LayerArt layer={sample('cheese', cheese.id, cheese.color)} />}
                  name={cheese.name}
                  detail={cheese.description}
                  price={`${plusPrice(cheese.price)} por fatia`}
                />
              )
            })}
          </div>
        </div>
      )
    }

    case 'extras': {
      const used = config.toppings.length
      const group = (name: string, list: Topping[]) => (
        <fieldset>
          <legend>{name}</legend>
          <div className="options">
            {list.map((topping) => {
              const count = countOf(config.toppings, topping.id)
              const canAdd = canAddTopping(config, topping.id)
              const add = () =>
                canAdd
                  ? dispatch({ type: 'topping-add', id: topping.id })
                  : notify(
                      used >= LIMITS.toppings
                        ? `Limite de ${LIMITS.toppings} porções. Tire uma para trocar.`
                        : `${topping.name}: no máximo ${topping.max} porções.`,
                    )
              return (
                <OptionCard
                  key={topping.id}
                  pressed={count > 0}
                  blocked={count === 0 && !canAdd}
                  onClick={() => (count > 0 && topping.max === 1 ? dispatch({ type: 'topping-remove', id: topping.id }) : add())}
                  art={<LayerArt layer={sample(kindOf[topping.id], topping.id, topping.color)} />}
                  name={topping.name}
                  detail={topping.description}
                  price={plusPrice(topping.price)}
                >
                  {topping.max > 1 && count > 0 && (
                    <div className="option-extra">
                      <Stepper
                        label={`porções de ${topping.name.toLowerCase()}`}
                        value={count}
                        min={0}
                        max={topping.max}
                        onChange={(value) =>
                          value > count ? add() : dispatch({ type: 'topping-remove', id: topping.id })
                        }
                        unit={(value) => `${value}x`}
                      />
                    </div>
                  )}
                </OptionCard>
              )
            })}
          </div>
        </fieldset>
      )
      return (
        <div className="step-groups">
          <div className="step-info">
            <Counter value={used} max={LIMITS.toppings} label="porções" />
            <span className="hint">Cada item cai por cima do anterior.</span>
          </div>
          {group('Saladas', toppings.filter((topping) => topping.group === 'salada'))}
          {group('Extras', toppings.filter((topping) => topping.group === 'extra'))}
        </div>
      )
    }

    case 'molhos': {
      const full = config.sauces.length >= LIMITS.sauces
      return (
        <div className="step-groups">
          <div className="step-info">
            <Counter value={config.sauces.length} max={LIMITS.sauces} label="molhos" />
            {freeSauces && <span className="hint">{freeSauces}</span>}
          </div>
          <div className="options">
            {sauces.map((sauce) => {
              const on = config.sauces.includes(sauce.id)
              return (
                <OptionCard
                  key={sauce.id}
                  pressed={on}
                  blocked={!on && full}
                  onClick={() =>
                    !on && full
                      ? notify(`Limite de ${LIMITS.sauces} molhos. Tire um para trocar.`)
                      : dispatch({ type: 'sauce', id: sauce.id })
                  }
                  art={<LayerArt layer={sample('sauce', sauce.id, sauce.color)} />}
                  name={sauce.name}
                  detail={sauce.description}
                  price={plusPrice(sauce.price)}
                />
              )
            })}
          </div>
        </div>
      )
    }

    case 'final': {
      const listed = base?.price !== undefined ? base : undefined
      const prices = listed ? priceChanges(config, listed) : priceOf(config)
      const label = listed ? changePrice : money
      return (
        <div className="step-groups">
          <fieldset>
            <legend>Toques finais</legend>
            <div className="options">
              <OptionCard
                pressed={config.toasted}
                onClick={() => dispatch({ type: 'toast', value: !config.toasted })}
                art={<span className="swatch swatch-butter" />}
                name="Pão selado na manteiga"
                detail="Crocante por dentro, dourado na chapa."
                price={plusPrice(TOAST_PRICE)}
              />
              <OptionCard
                pressed={config.flag}
                onClick={() => dispatch({ type: 'flag', value: !config.flag })}
                art={<span className="swatch swatch-flag" />}
                name="Bandeirinha da casa"
                detail="Um palito com a nossa bandeira por cima."
                price="grátis"
              />
            </div>
          </fieldset>
          <fieldset>
            <legend>Embrulho</legend>
            <div className="options">
              {wraps.map((wrap) => (
                <OptionCard
                  key={wrap.id}
                  role="radio"
                  pressed={config.wrap === wrap.id}
                  onClick={() => dispatch({ type: 'wrap', id: wrap.id })}
                  art={<span className={`swatch swatch-${wrap.id}`} />}
                  name={wrap.name}
                  detail={wrap.description}
                  price="grátis"
                />
              ))}
            </div>
          </fieldset>
          <section className="review card" aria-label="Resumo do seu burger">
            <h3>Seu {dish}</h3>
            <ul>
              {describeBurger(config, base?.extras).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <dl>
              {listed && (
                <div>
                  <dt>{listed.name}</dt>
                  <dd>{money(listed.price!)}</dd>
                </div>
              )}
              {parts.map(([part, name]) => (
                <div key={part}>
                  <dt>{name}</dt>
                  <dd>{label(prices[part])}</dd>
                </div>
              ))}
              <div className="review-total">
                <dt>Total</dt>
                <dd>{money(burgerPrice(config, listed))}</dd>
              </div>
            </dl>
          </section>
        </div>
      )
    }
  }
}
