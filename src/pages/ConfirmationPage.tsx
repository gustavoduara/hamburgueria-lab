import { Link } from 'wouter'
import Icon from '../components/Icon'
import ItemArt from '../components/ItemArt'
import { money } from '../lib/money'
import { getCustomerName, useLastOrder } from '../state/order'
import '../styles/bag.css'

// Confirmação do pedido simulado, com o resumo do que foi pedido.
export default function ConfirmationPage() {
  const order = useLastOrder()
  if (!order) {
    return (
      <div className="wrap bag-empty">
        <h1>Nenhum pedido por aqui</h1>
        <p className="muted">Quando você finalizar um pedido, a confirmação aparece nesta página.</p>
        <Link href="/" className="btn">
          Ver cardápio
        </Link>
      </div>
    )
  }
  const name = getCustomerName()
  return (
    <div className="wrap confirm">
      <span className="eyebrow">
        <Icon name="check" size={16} /> Pedido nº {order.number} confirmado
      </span>
      <h1>{name ? `Valeu, ${name}!` : 'Valeu!'} Seu burger já vai pra chapa.</h1>
      <p className="muted">
        {order.mode === 'entrega' ? `Entrega em ${order.area} em ${order.eta}.` : `Retirada no balcão em ${order.eta}.`} Pagamento:{' '}
        {order.payment === 'pix' ? 'Pix (simulado)' : 'na entrega (simulado)'}. É tudo de mentirinha: nada foi enviado nem
        cobrado.
      </p>
      <section className="checkout-summary card" aria-label="Resumo do pedido">
        <ul className="confirm-lines">
          {order.lines.map((line, index) => (
            <li key={`${line.name}-${index}`}>
              <span className="bag-art">
                <ItemArt art={line.art} />
              </span>
              <span>
                <strong>
                  {line.qty}x {line.name}
                </strong>
                {line.details.length > 0 && <small className="muted">{line.details.join(' · ')}</small>}
              </span>
              <span>{money(line.total)}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{money(order.subtotal)}</dd>
          </div>
          <div>
            <dt>{order.mode === 'entrega' ? 'Entrega' : 'Retirada'}</dt>
            <dd>{order.fee ? money(order.fee) : 'grátis'}</dd>
          </div>
          <div className="total">
            <dt>Total</dt>
            <dd>{money(order.total)}</dd>
          </div>
        </dl>
      </section>
      <Link href="/" className="btn">
        Fazer outro pedido
      </Link>
    </div>
  )
}
