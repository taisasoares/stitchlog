import { Check } from 'lucide-react'
import type { ExecutionAction } from '../../../domain/execution'
import { conditionText } from '../../../domain/recipeContent'

interface Props {
  loop: { stepKey: string; condition: string; ended: boolean }
  onAction: (action: ExecutionAction) => void
  unit: number
}

export function RowLoopControls({ loop, onAction, unit }: Props) {
  return (
    <div className="execution-loop">
      <p>{loop.ended ? 'Repetição encerrada' : 'Repetir até'}: <strong>{conditionText(loop.condition)}</strong></p>
      {loop.ended ? (
        <button className="secondary-action" onClick={() => onAction({ type: 'reopen_condition', scope: 'rows', stepKey: loop.stepKey, unit })} type="button">
          Continuar repetindo
        </button>
      ) : (
        <>
          <button className="execution-condition" onClick={() => onAction({ type: 'end_condition', scope: 'rows' })} type="button">
            <Check aria-hidden="true" size={20} />Condição atingida
          </button>
          <small>Uma volta que você ainda não começou não é contada.</small>
        </>
      )}
    </div>
  )
}
