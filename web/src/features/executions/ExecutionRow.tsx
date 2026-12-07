import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, formatDateTime, formatDuration } from '../../domain/format'
import type { Execution } from '../../types/execution'
import { RecipeCover } from '../recipes/RecipeCover'
import { ProgressBar } from './ProgressBar'

export function ExecutionRow({ execution }: { execution: Execution }) {
  const completed = execution.status === 'completed'
  const date = (completed && execution.completed_at) || execution.updated_at
  const action = completed ? 'Ver' : 'Retomar'

  return (
    <li className="execution-row">
      <div className="execution-row-cover">
        <RecipeCover recipeId={execution.recipe_id} variant="execution" />
      </div>
      <div className="execution-row-info">
        <h2>
          <Link
            aria-label={`${action} execução: ${execution.recipe_title}`}
            className="execution-row-link"
            to={`/executions/${execution.id}`}
          >
            {execution.recipe_title}
          </Link>
        </h2>
        <p>
          Iniciado em <time dateTime={execution.started_at}>{formatDate(execution.started_at)}</time>
          {' · '}
          {completed ? 'Concluído' : 'Atualizado'} em <time dateTime={date}>{formatDateTime(date)}</time>
          {completed && ` · ${formatDuration(execution.started_at, date)}`}
        </p>
      </div>
      <div className="execution-row-progress">
        {execution.progress === null
          ? <span title="O total depende de uma repetição ainda não encerrada.">Em aberto</span>
          : (
            <>
              <ProgressBar label={`Progresso: ${execution.progress}%`} value={execution.progress} />
              <strong>{execution.progress}%</strong>
            </>
          )}
      </div>
      <span aria-hidden="true" className="execution-row-action">{action}<ArrowRight size={17} /></span>
    </li>
  )
}
