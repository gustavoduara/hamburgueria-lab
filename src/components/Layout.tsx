import type { ReactNode } from 'react'
import { Link } from 'wouter'

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <header className="app-header">
        <Link href="/" className="app-brand">
          Hamburgueria
        </Link>
      </header>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        <p>Restaurante fictício, criado como projeto de portfólio.</p>
      </footer>
    </div>
  )
}
