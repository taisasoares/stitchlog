import { CheckCircle2, Clock3 } from 'lucide-react'
import type { TrackedExecution } from '../../../domain/execution'
import { ProgressBar } from '../ProgressBar'

export function ProgressPanel({ state }: { state: TrackedExecution }) {
  const { completed, completedItems, progress, totalItems } = state
  return (
    <div className={`progress-panel ${progress === null ? 'is-open' : ''}`}>
      <div className="progress-panel-copy">
        <span aria-hidden="true">{completed ? <CheckCircle2 size={24} /> : <Clock3 size={24} />}</span>
        <div>
          <small>Progresso do projeto</small>
          <strong>{progress === null ? `${completedItems} feitas` : `${progress}%`}</strong>
          <p>
            {progress === null
              ? 'O total depende de uma repetição ainda em aberto.'
              : `${completedItems} de ${totalItems}`}
          </p>
        </div>
      </div>
      {progress !== null && <ProgressBar className="large" label="Progresso" value={progress} />}
    </div>
  )
}
