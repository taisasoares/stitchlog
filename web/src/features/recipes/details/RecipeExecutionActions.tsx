import { CheckCircle2, LoaderCircle, Play, RotateCcw, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { formatLongDate, plural } from '../../../domain/format'
import { useAsync } from '../../../hooks/useAsync'
import { getApiErrorMessage } from '../../../services/apiClient'
import { createExecution, listExecutions } from '../../../services/executionsApi'

export function RecipeExecutionActions({ recipeId }: { recipeId: number }) {
  const navigate = useNavigate()
  const { data, error, loading } = useAsync((signal) => Promise.all(
    (['in_progress', 'completed'] as const).map((status) => (
      listExecutions({ recipeId, status, limit: 1, offset: 0 }, signal)
    )),
  ), recipeId)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  async function start() {
    setStarting(true)
    try {
      const execution = await createExecution(recipeId)
      navigate(`/executions/${execution.id}`)
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError))
      setStarting(false)
    }
  }

  const [running, done] = data ?? []
  const active = running?.items[0]
  const completions = done?.total ?? 0
  const lastCompletion = done?.items[0]?.completed_at

  function renderAction() {
    if (loading) {
      return (
        <span aria-live="polite" role="status">
          <LoaderCircle aria-hidden="true" className="spin-icon" size={20} />Consultando…
        </span>
      )
    }
    if (error) {
      return (
        <span aria-live="polite" role="status">
          <TriangleAlert aria-hidden="true" size={20} />Execução indisponível
        </span>
      )
    }
    if (active) {
      return (
        <Link to={`/executions/${active.id}`}>
          <RotateCcw aria-hidden="true" size={20} />Retomar execução
        </Link>
      )
    }
    return (
      <button disabled={starting} onClick={() => void start()} type="button">
        {starting
          ? <><LoaderCircle aria-hidden="true" className="spin-icon" size={20} />Iniciando…</>
          : <><Play aria-hidden="true" size={20} />Iniciar execução</>}
      </button>
    )
  }

  return (
    <>
      <div className="floating-execution-action">{renderAction()}</div>
      {completions > 0 && lastCompletion && (
        <section aria-labelledby="history-title" className="recipe-section details-content-section recipe-history">
          <h2 id="history-title">
            <CheckCircle2 aria-hidden="true" size={22} />
            Você já completou esta receita {plural(completions, 'vez', 'vezes')}
          </h2>
          <p>A última conclusão foi em {formatLongDate(lastCompletion)}.</p>
        </section>
      )}
    </>
  )
}
