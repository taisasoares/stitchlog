import { PiYarn } from 'react-icons/pi'
import { Link } from 'react-router-dom'

export function RecipeUnavailable({ message, title }: { message: string; title: string }) {
  return (
    <section className="recipe-details status-panel">
      <PiYarn aria-hidden="true" className="status-panel-icon" />
      <h1>{title}</h1>
      <p role="alert">{message}</p>
      <Link className="primary-action" to="/recipes">Voltar às receitas</Link>
    </section>
  )
}

export function RecipeLoading() {
  return (
    <section aria-busy="true" className="recipe-details-loading" role="status">
      <span className="details-loading-back" />
      <div className="details-loading-hero"><span /><div><span /><span /><span /><span /></div></div>
      <p>Carregando receita…</p>
    </section>
  )
}
