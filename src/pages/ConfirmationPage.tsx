import { lazy, Suspense, type CSSProperties } from 'react'
import { Link } from 'wouter'
import Icon from '../components/Icon'
import ItemArt from '../components/ItemArt'
import ChatPreview from '../components/ChatPreview'
import { dish, house, toHouse } from '../house'
import { feeLabel, money } from '../lib/money'
import { getOrderNotes, useLastOrder } from '../state/order'
import { orderLink, orderMessage } from '../state/whatsapp'
import '../styles/bag.css'

// A animação (Remotion) fica num arquivo à parte, baixado só nesta página.
const OrderPlayer = lazy(() => import('../video/OrderPlayer'))

const real = house.order.kind === 'whatsapp'

// Pedido pronto: animação, resumo e, nas casas que recebem pelo WhatsApp, a mensagem para enviar.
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
  const notes = getOrderNotes()
  const { name } = notes
  const message = orderMessage(order, notes)
  const firstBurger = order.lines.find((line) => line.art.kind === 'burger')
  return (
    <div className="wrap confirm">
      <span className="eyebrow">
        <Icon name="check" size={16} /> Pedido nº {order.number} {real ? 'pronto para enviar' : 'confirmado'}
      </span>
      <h1>
        {name ? `Valeu, ${name}!` : 'Valeu!'} {real ? 'Falta só mandar pra casa.' : `Seu ${dish} já vai pra chapa.`}
      </h1>
      <p className="muted">
        {order.mode === 'entrega' ? `Entrega: ${order.area}, ${order.eta}.` : `Retirada no balcão em ${order.eta}.`} Pagamento:{' '}
        {order.payment === 'pix' ? 'Pix' : `na ${order.mode}`}
        {real ? '.' : ' (simulado). É tudo de mentirinha: nada foi enviado nem cobrado.'}
      </p>
      {real && (
        <section className="send card" aria-label="Enviar o pedido">
          <div className="send-action">
            <h2>Envie pelo WhatsApp</h2>
            <p className="muted">
              {house.demo
                ? `Demonstração: o pedido não chega ${toHouse}. O WhatsApp abre para você escolher a conversa e ver como fica.`
                : `O WhatsApp abre com o pedido escrito. Confira e envie${order.mode === 'entrega' ? '; depois mande o endereço na conversa' : ''}.`}
            </p>
            <a className="btn whatsapp" href={orderLink(message)} target="_blank" rel="noreferrer">
              <Icon name="chat" /> {house.demo ? 'Testar no meu WhatsApp' : 'Enviar pedido'}
            </a>
          </div>
          <div>
            <p className="chat-title">É assim que chega para a casa</p>
            <ChatPreview message={message} />
          </div>
        </section>
      )}
      <div className="confirm-grid">
        <section className="confirm-video" aria-label="Animação do pedido indo para a embalagem">
          <Suspense
            fallback={
              <div className="order-player is-loading">{firstBurger && <ItemArt art={firstBurger.art} />}</div>
            }
          >
            <OrderPlayer order={order} />
          </Suspense>
        </section>
        <section className="checkout-summary card" aria-label="Resumo do pedido">
          <ul className="confirm-lines">
            {order.lines.map((line, index) => (
              <li key={`${line.name}-${index}`} style={{ '--i': index } as CSSProperties}>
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
              <dd>{feeLabel(order.fee)}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <Link href="/" className="btn">
        Fazer outro pedido
      </Link>
    </div>
  )
}
