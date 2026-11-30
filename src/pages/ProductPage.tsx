import { useState } from 'react'
import { Link, useParams } from 'wouter'
import ProductArt from '../components/art/ProductArt'
import Icon from '../components/Icon'
import { categoryNames, findProduct } from '../data/products'
import { money } from '../lib/money'
import { addProduct } from '../state/bag'
import { showToast } from '../state/toast'
import { loadingThen } from '../state/loader'
import { Stepper } from './builder/parts'
import NotFoundPage from './NotFoundPage'
import '../styles/product.css'

// Página de um acompanhamento, bebida ou sobremesa: escolhe a opção e a quantidade.
export default function ProductPage() {
  const { id = '' } = useParams<{ id: string }>()
  const product = findProduct(id)
  const [choiceId, setChoiceId] = useState(product?.option.choices[0].id)
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  if (!product) return <NotFoundPage />

  const choice = product.option.choices.find((item) => item.id === choiceId) ?? product.option.choices[0]
  const hasChoices = product.option.choices.length > 1

  return (
    <div className="wrap product">
      <Link href="/" className="back-link">
        <Icon name="back" size={18} /> {categoryNames[product.category]}
      </Link>
      <div className="product-grid">
        <div className="product-art card">
          <ProductArt kind={product.art} />
        </div>
        <div className="product-info">
          {product.tags && (
            <div className="menu-row-tags">
              {product.tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>
          )}
          <h1>{product.name}</h1>
          <p className="muted">{product.description}</p>

          {hasChoices && (
            <fieldset className="product-choices">
              <legend>{product.option.label}</legend>
              <div className="choice-row" role="radiogroup" aria-label={product.option.label}>
                {product.option.choices.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={item.id === choice.id}
                    className="choice"
                    onClick={() => setChoiceId(item.id)}
                  >
                    <strong>{item.name}</strong>
                    <span>{money(item.price)}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="product-buy">
            <Stepper label="quantidade" value={quantity} min={1} max={10} onChange={setQuantity} />
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                await loadingThen('Colocando na sacola...', 650, () => {
                  addProduct(product.id, choice.id, quantity)
                  showToast(`${product.name} na sacola!`, { href: '/sacola', label: 'Ver sacola' })
                  setQuantity(1)
                })
                setBusy(false)
              }}
            >
              Adicionar · {money(choice.price * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
