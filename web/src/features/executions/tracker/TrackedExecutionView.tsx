import { ArrowLeft, BookOpen, LoaderCircle, PartyPopper, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BackLink } from '../../../components/ui/BackLink'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { indexSteps, type ExecutionAction } from '../../../domain/execution'
import { getApiErrorMessage } from '../../../services/apiClient'
import { createExecution } from '../../../services/executionsApi'
import type { Execution } from '../../../types/execution'
import { chainEffect, type ChainEffect } from './chainEffect'
import { ChainDialog } from './ChainDialog'
import { ConfettiRain } from './ConfettiRain'
import { CurrentPosition } from './CurrentPosition'
import { ExecutionOutline } from './ExecutionOutline'
import { ExecutionTimeline } from './ExecutionTimeline'
import { ProgressPanel } from './ProgressPanel'
import { useTrackedExecution } from './useTrackedExecution'

export function TrackedExecutionView({ execution }: { execution: Execution }) {
  const navigate = useNavigate()
  const { state, loadError, saving, celebration, endCelebration, onAction, onConfirmedAction } = useTrackedExecution(execution.id)
  const [restartDialog, setRestartDialog] = useState(false)
  const [chain, setChain] = useState<(ChainEffect & { action: ExecutionAction }) | null>(null)
  const places = useMemo(() => indexSteps(state?.content.sections ?? []), [state?.content])

  async function startOnNewVersion() {
    try {
      const created = await createExecution(execution.recipe_id)
      navigate(`/executions/${created.id}`)
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError))
      throw requestError
    }
  }

  if (loadError) {
    return (
      <div className="execution-inline-error" role="alert">
        <p>{loadError}</p>
        <Link className="secondary-action" to="/executions">Voltar aos projetos</Link>
      </div>
    )
  }
  if (!state) {
    return (
      <div className="execution-state-loading" aria-live="polite" role="status">
        <LoaderCircle aria-hidden="true" className="spin-icon" size={22} />Preparando seu progresso…
      </div>
    )
  }

  const { completed, cursor } = state

  function onPositionAction(action: ExecutionAction) {
    if (saving) return
    const effect = cursor && chainEffect(action, state!, places.get(cursor.stepKey)!)
    if (effect) setChain({ ...effect, action })
    else onAction(action)
  }

  return (
    <section aria-busy={saving} className="execution-page">
      {celebration > 0 && <ConfettiRain key={celebration} onDone={endCelebration} />}

      <header className="execution-detail-header">
        <div className="execution-detail-toolbar">
          <BackLink fallback="/executions" fallbackLabel="Voltar aos projetos"><ArrowLeft aria-hidden="true" size={18} /></BackLink>
          <Link to={`/recipes/${execution.recipe_id}`}><BookOpen aria-hidden="true" size={18} />Ver receita</Link>
        </div>
        <div className="execution-detail-title">
          <div>
            <p className="eyebrow">{completed ? 'Execução concluída' : 'Em andamento'}</p>
            <h1>{execution.recipe_title}</h1>
          </div>
        </div>
      </header>

      {state.outdated && (
        <div className="execution-outdated" role="status">
          <p>A receita mudou depois que você começou.</p>
          <button className="secondary-action" onClick={() => setRestartDialog(true)} type="button">
            <RefreshCw aria-hidden="true" size={17} />Começar com a versão nova
          </button>
        </div>
      )}

      <ProgressPanel state={state} />

      <div className="execution-workspace">
        <div className="execution-main-column">
          {cursor ? (
            <CurrentPosition onAction={onPositionAction} place={places.get(cursor.stepKey)!} places={places} state={state} />
          ) : (
            <div className="execution-card-now execution-finished">
              <PartyPopper aria-hidden="true" size={36} />
              <h2>{completed ? 'Peça concluída!' : 'Fim do roteiro'}</h2>
              <p>Para rever algo, use o botão abaixo ou toque num item do roteiro.</p>
              <button className="secondary-action" onClick={() => onAction({ type: 'back' })} type="button">
                <ArrowLeft aria-hidden="true" size={18} />Voltar
              </button>
            </div>
          )}
        </div>

        <aside className="execution-outline-column">
          <ExecutionOutline onAction={onAction} onRestart={onConfirmedAction} places={places} state={state} />
        </aside>
      </div>

      <ExecutionTimeline places={places} state={state} />

      <ChainDialog
        effect={chain}
        onClose={() => setChain(null)}
        onConfirm={async () => {
          if (chain) await onConfirmedAction(chain.action)
        }}
      />

      <ConfirmDialog
        confirmLabel="Começar de novo"
        description="Será criada outra execução, do começo, com a receita atual. Esta continua guardada em Execuções."
        onClose={() => setRestartDialog(false)}
        onConfirm={startOnNewVersion}
        open={restartDialog}
        pendingLabel="Criando…"
        title="Começar com a versão nova?"
      />
    </section>
  )
}
