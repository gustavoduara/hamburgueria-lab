import { house } from '../house'
import { money } from '../lib/money'
import type { Order, OrderNotes } from './order'

// Pedido escrito como mensagem de WhatsApp, pronto para a cozinha ler. O endereço não passa
// pelo site: a pessoa manda na conversa com a casa.
export function orderMessage(order: Order, { name, note }: OrderNotes) {
  const delivery = order.mode === 'entrega'
  const items = order.lines.flatMap((line) => [
    `*${line.qty}x ${line.name}* - ${money(line.total)}`,
    ...(line.standard ? [] : line.details.map((detail) => `  - ${detail}`)),
  ])
  return [
    `*Pedido pelo site* (nº ${order.number})`,
    ...(name ? [`Nome: ${name}`] : []),
    '',
    ...items,
    '',
    ...(delivery ? [`Subtotal: ${money(order.subtotal)}`, `Entrega (${order.area}): ${order.fee === null ? 'a confirmar' : money(order.fee)}`] : ['Retirada no balcão']),
    `*Total: ${money(order.total)}*${order.fee === null ? ' + entrega' : ''}`,
    `Pagamento: ${order.payment === 'pix' ? 'Pix' : delivery ? 'na entrega' : 'na retirada'}`,
    ...(note ? [`Obs.: ${note}`] : []),
    ...(delivery ? ['', 'Já mando o endereço aqui na conversa.'] : []),
  ].join('\n')
}

// Na demonstração o link vai sem número: o WhatsApp pergunta para quem mandar, e nada chega
// ao restaurante por engano.
export function orderLink(message: string) {
  const phone = house.order.kind === 'whatsapp' && !house.demo ? house.order.phone : ''
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}
