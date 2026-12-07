import { AlertTriangle, ArrowLeft, LoaderCircle } from 'lucide-react'
import { PiYarn } from 'react-icons/pi'
import { Link, useParams } from 'react-router-dom'
import { TrackedExecutionView } from '../features/executions/tracker/TrackedExecutionView'
import { parseId } from '../domain/routeId'
import { useAsync } from '../hooks/useAsync'
import { getExecution } from '../services/executionsApi'

export function ExecutionDetailsPage() {
  const { id } = useParams()
  const executionId = parseId(id)
  const { data: execution, error } = useAsync((signal) => getExecution(executionId!, signal), executionId)

  if (executionId === null) {
    return (
      <section className="execution-status-panel">
        <AlertTriangle aria-hidden="true" size={38} />
        <h1>Execução inválida</h1>
        <p role="alert">O endereço informado não corresponde a uma execução válida.</p>
        <Link className="primary-action" to="/executions"><ArrowLeft aria-hidden="true" size={18} />Voltar aos projetos</Link>
      </section>
    )
  }
  if (error) {
    return (
      <section className="execution-status-panel">
        <PiYarn aria-hidden="true" className="yarn-icon" />
        <h1>Não foi possível abrir este projeto</h1>
        <p role="alert">{error}</p>
        <Link className="primary-action" to="/executions"><ArrowLeft aria-hidden="true" size={18} />Voltar aos projetos</Link>
      </section>
    )
  }
  if (!execution) {
    return (
      <section className="execution-detail-loading" aria-busy="true" role="status">
        <div><LoaderCircle aria-hidden="true" className="spin-icon" size={22} />Carregando execução…</div>
        <span /><span /><span />
      </section>
    )
  }
  return <TrackedExecutionView execution={execution} key={executionId} />
}
