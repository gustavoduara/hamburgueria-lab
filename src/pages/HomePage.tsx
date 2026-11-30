import { useMemo, useRef, useState } from 'react'
import { Link } from 'wouter'
import { emptyBurger, type BurgerConfig } from '../burger/config'
import { layersOf } from '../burger/layers'
import BurgerArt from '../components/art/BurgerArt'
import ProductArt from '../components/art/ProductArt'
import Icon from '../components/Icon'
import MenuRow from '../components/MenuRow'
import { categoryNames, fromPrice, products, type Category } from '../data/products'
import { neighborhoods, openStatus, restaurant } from '../data/restaurant'
import { money } from '../lib/money'
import { useReducedMotion } from '../lib/motionPreference'
import { matches } from '../lib/text'
import '../styles/home.css'

// Burger da capa: o desenho se monta camada por camada ao abrir a página.
const coverBurger: BurgerConfig = {
  ...emptyBurger,
  bun: 'brioche',
  meat: 'blend',
  patties: 2,
  cheeses: ['cheddar'],
  toppings: ['alface', 'tomate', 'bacon'],
  sauces: ['maionese'],
  flag: true,
}

type SectionId = 'monte' | Category

export default function HomePage() {
  const [query, setQuery] = useState('')
  const reduced = useReducedMotion()
  const sections = useRef(new Map<SectionId, HTMLElement>())
  const status = openStatus()
  const cheapest = Math.min(...neighborhoods.map((n) => n.fee))
  const coverLayers = useMemo(() => layersOf(coverBurger, { withTop: true }), [])

  const results = useMemo(
    () => (query.trim() ? products.filter((product) => matches(query, product.name, product.description, categoryNames[product.category])) : []),
    [query],
  )

  const chips: { id: SectionId; label: string }[] = [
    { id: 'monte', label: 'Monte o seu' },
    { id: 'acompanhamentos', label: 'Acompanhamentos' },
    { id: 'bebidas', label: 'Bebidas' },
    { id: 'sobremesas', label: 'Sobremesas' },
  ]

  function jump(id: SectionId) {
    setQuery('')
    requestAnimationFrame(() => sections.current.get(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }))
  }

  const register = (id: SectionId) => (element: HTMLElement | null) => {
    if (element) sections.current.set(id, element)
    else sections.current.delete(id)
  }

  const productList = (category: Category) =>
    products
      .filter((product) => product.category === category)
      .map((product) => (
        <MenuRow
          key={product.id}
          href={`/produto/${product.id}`}
          name={product.name}
          description={product.description}
          price={product.option.choices.length > 1 ? `a partir de ${money(fromPrice(product))}` : money(fromPrice(product))}
          art={<ProductArt kind={product.art} />}
          tags={product.tags}
        />
      ))

  return (
    <div className="home">
      <div className="wrap home-strip">
        <span className={status.open ? 'status is-open' : 'status'}>
          <span className="status-dot" aria-hidden="true" />
          {status.text}
        </span>
        <span>
          <Icon name="bike" size={16} /> Entrega a partir de {money(cheapest)}
        </span>
        <span>
          <Icon name="pin" size={16} /> {restaurant.district}
        </span>
      </div>

      <section className="wrap cover" aria-labelledby="capa-titulo">
        <div className="cover-card">
          <div className="cover-text">
            <span className="eyebrow">
              <Icon name="flame" size={16} /> {restaurant.tagline}
            </span>
            <h1 id="capa-titulo">Do seu jeito, camada por camada.</h1>
            <p>Escolha pão, carne, queijo e o resto. A gente empilha na sua frente, em 3D, antes de embrulhar.</p>
            <div className="cover-actions">
              <Link href="/montar" className="btn">
                <Icon name="burger" /> Montar meu burger
              </Link>
              <button type="button" className="btn ghost" onClick={() => jump('acompanhamentos')}>
                Ver cardápio
              </button>
            </div>
          </div>
          <div className="cover-art">
            <BurgerArt layers={coverLayers} flag className="cover-burger" stagger={!reduced} />
          </div>
        </div>
      </section>

      <div className="wrap menu-tools">
        <label className="search">
          <Icon name="search" size={20} />
          <span className="sr-only">Buscar no cardápio</span>
          <input
            type="search"
            placeholder="Buscar no cardápio"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Limpar busca">
              <Icon name="close" size={18} />
            </button>
          )}
        </label>
        <nav className="chips" aria-label="Categorias do cardápio">
          {chips.map((chip) => (
            <button key={chip.id} type="button" className="chip" onClick={() => jump(chip.id)}>
              {chip.label}
            </button>
          ))}
        </nav>
      </div>

      {query.trim() ? (
        <section className="wrap menu-section" aria-live="polite">
          <h2>
            {results.length ? `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}` : 'Nada encontrado'} para “{query.trim()}”
          </h2>
          {results.length ? (
            <ul className="menu-list">
              {results.map((product) => (
                <MenuRow
                  key={product.id}
                  href={`/produto/${product.id}`}
                  name={product.name}
                  description={product.description}
                  price={money(fromPrice(product))}
                  art={<ProductArt kind={product.art} />}
                />
              ))}
            </ul>
          ) : (
            <p className="muted">
              Que tal montar do seu jeito? <Link href="/montar">Abrir o montador</Link>
            </p>
          )}
        </section>
      ) : (
        <>
          <section className="wrap menu-section" ref={register('monte')} aria-labelledby="monte-titulo">
            <Link href="/montar" className="build-card">
              <span className="build-card-text">
                <span className="tag red">Montador 3D</span>
                <strong id="monte-titulo">Monte o seu burger</strong>
                <span>4 pães, 4 carnes, 4 queijos e 13 coberturas. Você vê cada camada cair na hora.</span>
                <span className="build-card-cta">
                  Começar a montar <Icon name="next" size={18} />
                </span>
              </span>
              <span className="build-card-art" aria-hidden="true">
                <Icon name="layers" size={56} strokeWidth={1.6} />
              </span>
            </Link>
          </section>

          {(['acompanhamentos', 'bebidas', 'sobremesas'] as Category[]).map((category) => (
            <section key={category} className="wrap menu-section" ref={register(category)} aria-labelledby={`${category}-titulo`}>
              <h2 id={`${category}-titulo`}>{categoryNames[category]}</h2>
              <ul className="menu-list">{productList(category)}</ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}
