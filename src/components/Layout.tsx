import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { Logo } from '../brand/Logo'
import Icon, { type IconName } from './Icon'
import { countOf, useBag } from '../state/bag'
import { useToast } from '../state/toast'

type NavLink = { href: string; label: string; short: string; icon: IconName }

const mainLinks: NavLink[] = [
  { href: '/', label: 'Início', short: 'Início', icon: 'home' },
  { href: '/montar', label: 'Monte o seu', short: 'Montar', icon: 'burger' },
  { href: '/restaurante', label: 'A casa', short: 'A casa', icon: 'store' },
]

const bagLink: NavLink = { href: '/sacola', label: 'Sacola', short: 'Sacola', icon: 'bag' }

// A barra de baixo do celular segue a ordem de um app de entrega.
const tabLinks = [mainLinks[0], mainLinks[1], bagLink, mainLinks[2]]

function isActive(location: string, href: string) {
  return href === '/' ? location === '/' : location === href || location.startsWith(`${href}/`)
}

export default function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation()
  const main = useRef<HTMLElement>(null)
  const count = countOf(useBag())
  const toast = useToast()
  const current = (href: string) => (isActive(location, href) ? 'page' : undefined)

  // Página nova começa do topo, como num site comum.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location])
  // No montador a barra de atalhos e o rodapé saem para sobrar espaço para o burger.
  const focused = isActive(location, '/montar')

  return (
    <div className={focused ? 'app app--focus' : 'app'}>
      {/* Um link comum mudaria a rota (#), então o atalho só leva o foco ao conteúdo. */}
      <a
        className="skip-link"
        href="#conteudo"
        onClick={(event) => {
          event.preventDefault()
          main.current?.focus()
        }}
      >
        Pular para o conteúdo
      </a>

      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link href="/" className="topbar-brand" aria-label="Empilha, página inicial">
            <Logo markSize={38} />
          </Link>
          <nav className="topnav" aria-label="Principal">
            {mainLinks.map((link) => (
              <Link key={link.href} href={link.href} aria-current={current(link.href)}>
                {link.label}
              </Link>
            ))}
          </nav>
          <Link href={bagLink.href} className="bag-button" aria-current={current(bagLink.href)}>
            <Icon name="bag" />
            <span className="bag-label">Sacola</span>
            {count > 0 && (
              <span className="bag-count" aria-label={`${count} ${count === 1 ? 'item' : 'itens'}`}>
                {count}
              </span>
            )}
          </Link>
        </div>
      </header>

      <main id="conteudo" className="app-main" ref={main} tabIndex={-1}>
        {children}
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <Logo markSize={44} />
          <p>
            A Empilha é uma hamburgueria fictícia, criada como projeto de portfólio. Cardápio,
            preços e endereço são inventados, e nenhum pedido é enviado ou cobrado.
          </p>
        </div>
      </footer>

      <nav className="tabbar" aria-label="Atalhos">
        {tabLinks.map((link) => (
          <Link key={link.href} href={link.href} aria-current={current(link.href)}>
            <Icon name={link.icon} size={22} />
            {link.short}
            {link.href === '/sacola' && count > 0 && (
              <span className="bag-count" aria-label={`${count} ${count === 1 ? 'item' : 'itens'}`}>
                {count}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="toast-area" role="status" aria-live="polite">
        {toast && (
          <p key={toast.id} className="toast">
            <Icon name="check" size={18} strokeWidth={3} />
            {toast.text}
            {toast.link && <Link href={toast.link.href}>{toast.link.label}</Link>}
          </p>
        )}
      </div>
    </div>
  )
}
