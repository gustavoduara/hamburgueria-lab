import { useMemo, useState } from 'react'
import { Link, useParams } from 'wouter'
import { capital, dishes } from '../house'
import { describeBurger } from '../burger/describe'
import { layersOf } from '../burger/layers'
import { burgerPrice } from '../burger/pricing'
import Icon from '../components/Icon'
import { findReadyBurger } from '../data/readyBurgers'
import { money } from '../lib/money'
import { addBurger } from '../state/bag'
import { showToast } from '../state/toast'
import { loadingThen } from '../state/loader'
import { waitForStage } from '../stage/stageClock'
import BurgerStage from '../stage/BurgerStage'
import { Stepper } from './builder/parts'
import NotFoundPage from './NotFoundPage'
import '../styles/burger.css'

// Página de um burger da casa: ele se monta em 3D na frente da pessoa.
export default function BurgerPage() {
  const { id } = useParams<{ id: string }>()
  const burger = findReadyBurger(id)
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  // trocar a chave recomeça a montagem do zero
  const [replay, setReplay] = useState(0)
  const layers = useMemo(() => (burger ? layersOf(burger.config, { withTop: true }) : []), [burger])
  if (!burger) return <NotFoundPage />

  const price = burgerPrice(burger.config, burger)
  const label = `${burger.name} em 3D, com ${layers.map((layer) => layer.name).join(', ')}`

  return (
    <div className="wrap burger-page">
      <Link href="/" className="back-link">
        <Icon name="back" size={18} /> {capital(dishes)} da casa
      </Link>
      <div className="burger-grid">
        <section className="burger-stage" aria-label="Montagem do burger">
          <div className="stage-frame">
            <BurgerStage key={replay} layers={layers} flag={burger.config.flag} label={label} />
          </div>
          <button type="button" className="btn ghost small replay" onClick={() => setReplay((value) => value + 1)}>
            <Icon name="rotate" size={18} /> Ver a montagem de novo
          </button>
        </section>

        <section className="burger-info">
          <div className="menu-row-tags">
            {burger.tags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
          <h1>{burger.name}</h1>
          <p className="muted">{burger.description}</p>
          <ul className="burger-parts">
            {describeBurger(burger.config, burger.extras).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="burger-price">{money(price)}</p>

          <div className="burger-actions">
            <Link href={`/montar/${burger.id}`} className="btn mustard">
              <Icon name="edit" size={20} /> Personalizar
            </Link>
            <div className="product-buy">
              <Stepper label="quantidade" value={quantity} min={1} max={10} onChange={setQuantity} />
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  // se ainda tem ingrediente caindo, a tela espera a montagem terminar
                  await waitForStage()
                  await loadingThen('Colocando na sacola...', 700, () => {
                    addBurger(burger.config, quantity, burger.id)
                    showToast(`${burger.name} na sacola!`, { href: '/sacola', label: 'Ver sacola' })
                    setQuantity(1)
                  })
                  setBusy(false)
                }}
              >
                Adicionar · {money(price * quantity)}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
