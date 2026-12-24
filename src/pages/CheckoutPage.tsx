import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'wouter'
import Icon from '../components/Icon'
import { neighborhoods, openStatus, restaurant } from '../data/restaurant'
import { house, ofHouse } from '../house'
import { feeLabel, money } from '../lib/money'
import { clearBag, itemName, subtotalOf, unitPrice, useBag } from '../state/bag'
import { placeOrder, type Order } from '../state/order'
import { loadingThen } from '../state/loader'
import '../styles/bag.css'

const real = house.order.kind === 'whatsapp'

// Finalização. Nunca pede cartão, telefone nem endereço. Conforme a casa, o pedido é só
// simulado ou vira uma mensagem de WhatsApp, enviada pela própria pessoa na tela seguinte.
export default function CheckoutPage() {
  const items = useBag()
  const [, navigate] = useLocation()
  const [mode, setMode] = useState<Order['mode']>('entrega')
  const [areaId, setAreaId] = useState(neighborhoods[0].id)
  const [payment, setPayment] = useState<Order['payment']>('pix')
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const status = openStatus()
  const [sending, setSending] = useState(false)
  const area = neighborhoods.find((item) => item.id === areaId)!
  const subtotal = subtotalOf(items)
  const fee = mode === 'entrega' ? area.fee : 0

  if (!items.length) {
    return (
      <div className="wrap bag-empty">
        <h1>Nada para finalizar</h1>
        <p className="muted">Sua sacola está vazia.</p>
        <Link href="/" className="btn">
          Ver cardápio
        </Link>
      </div>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    // a tela de carregamento cobre o "envio" e segue aberta até a confirmação chegar
    loadingThen(real ? 'Escrevendo o pedido...' : 'Enviando o pedido...', 1100, () => {
      placeOrder(items, { mode, area, payment, name, note }, restaurant.pickupTime)
      clearBag()
      navigate('/pedido')
    })
  }

  return (
    <div className="wrap checkout">
      <h1>Finalizar pedido</h1>
      <p className="privacy" role="note">
        <Icon name="sparkle" size={18} />
        {real
          ? `O pedido vai pronto para o WhatsApp ${ofHouse}. O endereço e o pagamento você combina na conversa.`
          : 'Pedido de mentirinha: não pedimos cartão, telefone nem endereço, e nada é cobrado ou enviado.'}
      </p>
      {real && !status.open && (
        <p className="closed-note" role="note">
          <Icon name="clock" size={18} />
          {status.text}. Você pode enviar o pedido agora, e a casa responde quando abrir.
        </p>
      )}
      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={submit} id="finalizar">
          <fieldset>
            <legend>Como você quer receber?</legend>
            <div className="radio-cards">
              <label className="radio-card">
                <input type="radio" name="modo" checked={mode === 'entrega'} onChange={() => setMode('entrega')} />
                <span>
                  <strong>Entrega</strong>
                  <small>{real ? 'Escolha o bairro' : 'Escolha o bairro (todos fictícios)'}</small>
                </span>
              </label>
              <label className="radio-card">
                <input type="radio" name="modo" checked={mode === 'retirada'} onChange={() => setMode('retirada')} />
                <span>
                  <strong>Retirar no balcão</strong>
                  <small>
                    {restaurant.street} · pronto em {restaurant.pickupTime}
                  </small>
                </span>
              </label>
            </div>
            {mode === 'entrega' && (
              <label className="field">
                Bairro
                <select value={areaId} onChange={(event) => setAreaId(event.target.value)}>
                  {neighborhoods.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.fee === null ? 'taxa a confirmar' : money(item.fee)} · {item.time}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </fieldset>

          <fieldset>
            <legend>Como você vai pagar?</legend>
            <div className="radio-cards">
              <label className="radio-card">
                <input type="radio" name="pagamento" checked={payment === 'pix'} onChange={() => setPayment('pix')} />
                <span>
                  <strong>{real ? 'Pix' : 'Pix (simulado)'}</strong>
                  <small>{real ? 'A casa manda a chave na conversa' : 'Nenhum código de verdade é gerado'}</small>
                </span>
              </label>
              <label className="radio-card">
                <input type="radio" name="pagamento" checked={payment === 'na-entrega'} onChange={() => setPayment('na-entrega')} />
                <span>
                  <strong>
                    Pagar na {mode}
                    {!real && ' (simulado)'}
                  </strong>
                  <small>{real ? 'Cartão ou dinheiro' : 'Cartão ou dinheiro, só de faz de conta'}</small>
                </span>
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Como podemos te chamar?</legend>
            <label className="field">
              Nome ou apelido (opcional)
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={30} autoComplete="off" placeholder="Ex.: Ana" />
            </label>
            <small className="muted">{real ? 'Vai só na mensagem do pedido.' : 'Usado só na tela de confirmação.'} Não fica salvo.</small>
          </fieldset>

          <fieldset>
            <legend>Alguma observação?</legend>
            <label className="field">
              Para a cozinha (opcional)
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={200}
                rows={2}
                autoComplete="off"
                placeholder="Ex.: sem cebola, troco para R$ 100"
              />
            </label>
          </fieldset>
        </form>

        <aside className="checkout-summary card" aria-label="Resumo do pedido">
          <h2>Resumo</h2>
          <ul className="summary-lines">
            {items.map((item) => (
              <li key={item.key}>
                <span>
                  {item.qty}x {itemName(item)}
                </span>
                <span>{money(unitPrice(item) * item.qty)}</span>
              </li>
            ))}
          </ul>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{money(subtotal)}</dd>
            </div>
            <div>
              <dt>{mode === 'entrega' ? `Entrega (${area.name})` : 'Retirada'}</dt>
              <dd>{feeLabel(fee)}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>
                {money(subtotal + (fee ?? 0))}
                {fee === null && <small> + entrega</small>}
              </dd>
            </div>
          </dl>
          <button type="submit" form="finalizar" className="btn block" disabled={sending}>
            {real ? 'Conferir e enviar' : 'Enviar pedido simulado'}
          </button>
        </aside>
      </div>
    </div>
  )
}
