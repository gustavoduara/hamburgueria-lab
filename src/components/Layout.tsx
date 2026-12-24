import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { Logo } from '../brand/Logo'
import { dish, house, ofHouse } from '../house'
import Icon, { type IconName } from './Icon'
import { countOf, useBag } from '../state/bag'
import { useToast } from '../state/toast'
import { startLoading } from '../state/loader'
import LoadingScreen from './LoadingScreen'
import FpsMeter from './FpsMeter'
import { hasFlag } from '../lib/flags'
import { preloadStage } from '../stage/loadStage'
import { chooseMode, reviveAnimations, useQuality } from '../stage/quality'

const showFps = hasFlag('fps')

type NavLink = { href: string; label: string; short: string; icon: IconName }

const mainLinks: NavLink[] = [
  { href: '/', label: 'Início', short: 'Início', icon: 'home' },
  { href: '/montar', label: 'Monte o seu', short: 'Montar', icon: 'burger' },
  { href: '/restaurante', label: 'A casa', short: 'A casa', icon: 'store' },
]

const bagLink: NavLink = { href: '/sacola', label: 'Sacola', short: 'Sacola', icon: 'bag' }

// A barra de baixo do celular segue a ordem de um app de entrega.
const tabLinks = [mainLinks[0], mainLinks[1], bagLink, mainLinks[2]]

// Texto da tela de carregamento conforme a página que está abrindo.
function loadingLabel(location: string) {
  if (location.startsWith('/montar')) return 'Acendendo a chapa...'
  if (location.startsWith('/burger/')) return `Abrindo o ${dish}...`
  if (location.startsWith('/produto/')) return 'Abrindo o produto...'
  if (location === '/sacola') return 'Abrindo a sacola...'
  if (location === '/finalizar') return 'Preparando a finalização...'
  if (location === '/pedido') return 'Confirmando o pedido...'
  return 'Carregando...'
}

function isActive(location: string, href: string) {
  return href === '/' ? location === '/' : location === href || location.startsWith(`${href}/`)
}

export default function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation()
  const main = useRef<HTMLElement>(null)
  const count = countOf(useBag())
  const toast = useToast()
  const quality = useQuality()

  // Encostou num link do montador ou de um burger: já começa a baixar o 3D.
  // Antes disso a biblioteca 3D não é baixada, e a página inicial fica leve.
  useEffect(() => {
    const intent = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="#/montar"], a[href^="#/burger/"]')
      if (link) preloadStage()
    }
    document.addEventListener('pointerover', intent, { passive: true })
    document.addEventListener('touchstart', intent, { passive: true })
    return () => {
      document.removeEventListener('pointerover', intent)
      document.removeEventListener('touchstart', intent)
    }
  }, [])
  const current = (href: string) => (isActive(location, href) ? 'page' : undefined)

  // Página nova começa do topo e passa pela tela de carregamento. A primeira abertura
  // também passa, menos na inicial, que já vem pronta com o site.
  const previous = useRef<string | null>(null)
  useEffect(() => {
    const from = previous.current
    previous.current = location
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (from === location) return
    // só limpou o endereço do montador (/montar/burger -> /montar): é a mesma página
    if (from?.startsWith('/montar/') && location === '/montar') return
    if (from === null && location === '/') return
    startLoading(loadingLabel(location), 450)
  }, [location])
  // No montador a barra de atalhos e o rodapé saem para sobrar espaço para o burger.
  const focused = isActive(location, '/montar')

  return (
    <div className={focused ? 'app app--focus' : 'app'}>
      <LoadingScreen />
      {showFps && <FpsMeter />}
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

      {house.demo && (
        <p className="demo-bar">
          Demonstração de proposta. <span>Este não é o site oficial {ofHouse}.</span>
        </p>
      )}

      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link href="/" className="topbar-brand" aria-label={`${house.name}, página inicial`}>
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
          <p>{house.footer}</p>
          <div className="footer-tools">
            <button
              type="button"
              className="footer-toggle"
              aria-pressed={quality.mode === 'leve'}
              onClick={() => chooseMode(quality.mode === 'leve' ? 'completo' : 'leve')}
            >
              Modo leve do 3D: <strong>{quality.mode === 'leve' ? 'ligado' : 'desligado'}</strong>
              {quality.auto && <small> (automático)</small>}
            </button>
            {quality.still && (
              <button type="button" className="footer-toggle" onClick={reviveAnimations}>
                Religar animações do 3D
              </button>
            )}
          </div>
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
