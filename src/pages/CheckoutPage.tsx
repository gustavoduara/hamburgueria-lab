import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'wouter'
import Icon from '../components/Icon'
import { neighborhoods, restaurant } from '../data/restaurant'
import { money } from '../lib/money'
import { clearBag, itemName, subtotalOf, unitPrice, useBag } from '../state/bag'
import { placeOrder, type Order } from '../state/order'
import { loadingThen } from '../state/loader'
import '../styles/bag.css'

// Finalização simulada: não pede cartão, telefone nem endereço, e nada é enviado.
export default function CheckoutPage() {
  const items = useBag()
  const [, navigate] = useLocation()
  const [mode, setMode] = useState<Order['mode']>('entrega')
  const [areaId, setAreaId] = useState(neighborhoods[0].id)
  const [payment, setPayment] = useState<Order['payment']>('pix')
  const [name, setName] = useState('')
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
    loadingThen('Enviando o pedido...', 1100, () => {
      placeOrder(items, { mode, area, payment, name }, restaurant.pickupTime)
      clearBag()
      navigate('/pedido')
    })
  }

  return (
    <div className="wrap checkout">
      <h1>Finalizar pedido</h1>
      <p className="privacy" role="note">
        <Icon name="sparkle" size={18} />
        Pedido de mentirinha: não pedimos cartão, telefone nem endereço, e nada é cobrado ou enviado.
      </p>
      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={submit} id="finalizar">
          <fieldset>
            <legend>Como você quer receber?</legend>
            <div className="radio-cards">
              <label className="radio-card">
                <input type="radio" name="modo" checked={mode === 'entrega'} onChange={() => setMode('entrega')} />
                <span>
                  <strong>Entrega</strong>
                  <small>Escolha o bairro (todos fictícios)</small>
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
                      {item.name} · {money(item.fee)} · {item.time}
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
                  <strong>Pix (simulado)</strong>
                  <small>Nenhum código de verdade é gerado</small>
                </span>
              </label>
              <label className="radio-card">
                <input type="radio" name="pagamento" checked={payment === 'na-entrega'} onChange={() => setPayment('na-entrega')} />
                <span>
                  <strong>Pagar na entrega (simulado)</strong>
                  <small>Cartão ou dinheiro, só de faz de conta</small>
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
            <small className="muted">Usado só na tela de confirmação. Não fica salvo.</small>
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
              <dd>{fee ? money(fee) : 'grátis'}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>{money(subtotal + fee)}</dd>
            </div>
          </dl>
          <button type="submit" form="finalizar" className="btn block" disabled={sending}>
            Enviar pedido simulado
          </button>
        </aside>
      </div>
    </div>
  )
}
