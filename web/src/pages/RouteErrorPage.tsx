import { Link } from 'react-router-dom'

export function RouteErrorPage() {
  return (
    <section className="status-page" role="alert">
      <p className="eyebrow">Algo deu errado</p>
      <h1>Não foi possível mostrar esta página</h1>
      <p>Tente recarregar. Se o problema continuar, saia da conta e entre novamente.</p>
      <button className="secondary-action" onClick={() => window.location.reload()} type="button">Recarregar</button>
      <Link to="/recipes">Voltar às receitas</Link>
    </section>
  )
}
