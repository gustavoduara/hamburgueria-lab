import { LogoMark } from '../brand/Logo'
import Icon from '../components/Icon'
import { hours, neighborhoods, openStatus, restaurant, shiftLabel } from '../data/restaurant'
import { money } from '../lib/money'
import '../styles/store.css'

// Mapa desenhado: ruas inventadas em volta da casa, com o selo da marca no lugar.
function MapArt() {
  return (
    <svg className="store-map" viewBox="0 0 320 180" role="img" aria-label="Mapa ilustrado com a Empilha na Rua das Chapas Quentes">
      <rect width="320" height="180" fill="#f2e2c4" />
      <path d="M0 62 H320 M0 128 H320 M84 0 V180 M214 0 V180" stroke="#fffaf1" strokeWidth="18" />
      <path d="M0 62 H320 M0 128 H320 M84 0 V180 M214 0 V180" stroke="#e5cfa8" strokeWidth="2" strokeDasharray="8 8" />
      <path d="M140 0 Q170 90 320 100" stroke="#fffaf1" strokeWidth="12" fill="none" />
      <rect x="236" y="138" width="60" height="32" rx="6" fill="#dcebc4" />
      <rect x="18" y="80" width="50" height="34" rx="6" fill="#dcebc4" />
      <text x="96" y="56" fontSize="11" fontWeight="700" fill="#5d4c42">R. das Chapas Quentes</text>
      <text x="222" y="122" fontSize="10" fontWeight="700" fill="#5d4c42">Av. do Picles</text>
      <g transform="translate(130 70)">
        <circle cx="20" cy="20" r="26" fill="#c4321a" opacity="0.18" />
        <LogoMark size={40} />
      </g>
    </svg>
  )
}

export default function StorePage() {
  const status = openStatus()
  const today = new Date().getDay()
  return (
    <div className="wrap store">
      <header className="store-head">
        <LogoMark size={72} />
        <div>
          <span className="eyebrow">A casa</span>
          <h1>{restaurant.name}</h1>
          <p className={status.open ? 'status is-open' : 'status'}>
            <span className="status-dot" aria-hidden="true" /> {status.text}
          </p>
        </div>
      </header>

      <p className="store-story">
        A Empilha nasceu de uma chapa de ferro, duas espátulas e a mania de montar o lanche do jeito certo: pão
        selado, carne no ponto, queijo derretendo e cada camada no seu lugar. Aqui você escolhe tudo e acompanha a
        montagem em 3D, até o burger ser embrulhado.
      </p>

      <div className="store-grid">
        <section className="card store-card" aria-labelledby="endereco">
          <h2 id="endereco">
            <Icon name="pin" /> Onde fica
          </h2>
          <MapArt />
          <p>
            <strong>{restaurant.street}</strong>
            <br />
            {restaurant.district} · {restaurant.city}
          </p>
          <p className="muted">Endereço inventado para o projeto. Retirada no balcão em {restaurant.pickupTime}.</p>
        </section>

        <section className="card store-card" aria-labelledby="horarios">
          <h2 id="horarios">
            <Icon name="clock" /> Horários
          </h2>
          <ul className="hours">
            {hours.map((entry) => (
              <li key={entry.day} className={entry.day === today ? 'is-today' : undefined}>
                <span>
                  {entry.name}
                  {entry.day === today && <span className="tag">hoje</span>}
                </span>
                <span>{shiftLabel(entry.shift)}</span>
              </li>
            ))}
          </ul>
          <p className="muted">Como os pedidos são simulados, dá para testar o site a qualquer hora.</p>
        </section>

        <section className="card store-card" aria-labelledby="entrega">
          <h2 id="entrega">
            <Icon name="bike" /> Bairros atendidos
          </h2>
          <ul className="areas">
            {neighborhoods.map((area) => (
              <li key={area.id}>
                <span>{area.name}</span>
                <span className="muted">{area.time}</span>
                <strong>{money(area.fee)}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="card store-card store-note" aria-labelledby="aviso">
          <h2 id="aviso">
            <Icon name="sparkle" /> Projeto de portfólio
          </h2>
          <p>
            A Empilha não existe: restaurante, cardápio, preços, bairros e endereço são fictícios. Os pedidos são só uma
            simulação. O site não pede cartão, telefone nem endereço, e nada é cobrado.
          </p>
        </section>
      </div>
    </div>
  )
}
