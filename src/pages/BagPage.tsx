import { Link } from 'wouter'
import { dish } from '../house'
import { LogoMark } from '../brand/Logo'
import Icon from '../components/Icon'
import ItemArt from '../components/ItemArt'
import { findProduct } from '../data/products'
import { cheapestFee } from '../data/restaurant'
import { money } from '../lib/money'
import { countOf, itemDetails, itemName, removeItem, setQty, subtotalOf, unitPrice, useBag, type BagItem } from '../state/bag'
import { Stepper } from './builder/parts'
import '../styles/bag.css'

const artOf = (item: BagItem) =>
  item.kind === 'burger'
    ? ({ kind: 'burger', config: item.config } as const)
    : ({ kind: 'product', art: findProduct(item.productId)!.art } as const)

export default function BagPage() {
  const items = useBag()
  const subtotal = subtotalOf(items)

  if (!items.length) {
    return (
      <div className="wrap bag-empty">
        <LogoMark size={96} />
        <h1>Sua sacola está vazia</h1>
        <p className="muted">Monte um {dish} do seu jeito ou escolha um da casa.</p>
        <div className="bag-empty-actions">
          <Link href="/montar" className="btn">
            <Icon name="burger" /> Montar meu {dish}
          </Link>
          <Link href="/" className="btn ghost">
            Ver cardápio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="wrap bag">
      <h1>Sacola</h1>
      <div className="bag-grid">
        <ul className="bag-list" aria-label="Itens da sacola">
          {items.map((item) => (
            <li key={item.key} className="bag-item card">
              <span className="bag-art">
                <ItemArt art={artOf(item)} />
              </span>
              <div className="bag-text">
                <strong>{itemName(item)}</strong>
                {itemDetails(item).length > 0 && (
                  <ul className="bag-details">
                    {itemDetails(item).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
                <div className="bag-row">
                  <Stepper label={`quantidade de ${itemName(item)}`} value={item.qty} min={1} max={10} onChange={(qty) => setQty(item.key, qty)} />
                  <span className="bag-price">{money(unitPrice(item) * item.qty)}</span>
                </div>
              </div>
              <button type="button" className="bag-remove" onClick={() => removeItem(item.key)} aria-label={`Tirar ${itemName(item)} da sacola`}>
                <Icon name="trash" size={20} />
              </button>
            </li>
          ))}
        </ul>

        <aside className="bag-summary card" aria-label="Resumo da sacola">
          <dl>
            <div>
              <dt>
                Subtotal ({countOf(items)} {countOf(items) === 1 ? 'item' : 'itens'})
              </dt>
              <dd>{money(subtotal)}</dd>
            </div>
            <div>
              <dt>Entrega</dt>
              <dd className="muted">{cheapestFee === null ? 'taxa conforme o bairro' : `a partir de ${money(cheapestFee)}`} ou retirada grátis</dd>
            </div>
          </dl>
          <Link href="/finalizar" className="btn block">
            Finalizar pedido · {money(subtotal)}
          </Link>
          <Link href="/" className="btn ghost block">
            Continuar pedindo
          </Link>
        </aside>
      </div>
    </div>
  )
}
