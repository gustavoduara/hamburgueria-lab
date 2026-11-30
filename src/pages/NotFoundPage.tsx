import { Link } from 'wouter'

export default function NotFoundPage() {
  return (
    <section className="page">
      <h1>Página não encontrada</h1>
      <p>
        <Link href="/">Voltar para o início</Link>
      </p>
    </section>
  )
}
