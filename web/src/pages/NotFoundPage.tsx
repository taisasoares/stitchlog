import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="status-page">
      <p className="eyebrow">Erro 404</p>
      <h1>Página não encontrada</h1>
      <Link to="/recipes">Voltar às receitas</Link>
    </section>
  )
}
