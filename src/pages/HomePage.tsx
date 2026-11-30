import { Link } from 'wouter'
import { LogoMark } from '../brand/Logo'
import Icon from '../components/Icon'
import '../styles/home.css'

export default function HomePage() {
  return (
    <section className="hero wrap">
      <div className="hero-card card">
        <div className="hero-text">
          <span className="eyebrow">
            <Icon name="flame" size={16} /> Hamburgueria de montar
          </span>
          <h1>Do seu jeito, camada por camada.</h1>
          <p className="muted">
            Escolha o pão, a carne, o queijo e o que mais quiser. A gente empilha na sua frente, em
            3D, antes de embrulhar.
          </p>
          <div className="hero-actions">
            <Link href="/montar" className="btn">
              <Icon name="burger" /> Montar meu burger
            </Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <LogoMark size={220} />
        </div>
      </div>
    </section>
  )
}
