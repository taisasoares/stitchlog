import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import {
  occurrenceKey,
  occurrenceTitle,
  type ExecutionAction,
  type StepPlace,
  type TrackedExecution,
} from '../../../domain/execution'
import { rowsPerPass } from '../../../domain/recipeContent'
import { ContentNote } from '../../content/ContentNote'
import { describePosition } from './positionDetails'
import { CurrentRow } from './CurrentRow'
import { RowLoopControls } from './RowLoopControls'

interface PositionProps {
  onAction: (action: ExecutionAction) => void
  place: StepPlace
  places: Map<string, StepPlace>
  state: TrackedExecution
}

export function CurrentPosition({ onAction, place, places, state }: PositionProps) {
  const cursor = state.cursor!
  const { block, section, step } = place
  const { context, done, loop, primary, row, singleItem, totalRows } = describePosition(place, state)

  return (
    <div className="execution-card-now">
      <p className="execution-context">{context}</p>
      <h2>
        {occurrenceTitle(cursor, places)}
        {cursor.type === 'row' && cursor.rowNumber !== null && totalRows !== null && <small> de {totalRows}</small>}
      </h2>
      {block && block.repeat.mode === 'fixed' && rowsPerPass(block) > 1 && (
        <p className="content-step-meta">O bloco tem {rowsPerPass(block)} carreiras e é feito {block.repeat.count}x.</p>
      )}
      {done && <p className="execution-done"><Check aria-hidden="true" size={17} />Concluída</p>}
      {section.note && <ContentNote text={section.note} />}
      {block?.note && <ContentNote text={block.note} />}

      {step.kind === 'guidance' && (
        <>
          <p className="execution-now-text execution-guidance">{step.text}</p>
          {!step.requiresCompletion && <p className="content-step-meta">Apenas informativa: não precisa ser marcada.</p>}
          {step.note && <ContentNote text={step.note} />}
        </>
      )}
      {row && <CurrentRow completed={done} glossary={state.content.glossary} key={occurrenceKey(cursor)} onAction={onAction} row={state.row} step={row} />}

      {loop && <RowLoopControls loop={loop} onAction={onAction} unit={cursor.unit} />}

      <div className="execution-controls">
        <button className="execution-back" onClick={() => onAction({ type: 'back' })} type="button">
          <ArrowLeft aria-hidden="true" size={22} />Voltar
        </button>
        <button className="execution-next" onClick={() => onAction({ type: 'advance' })} type="button">
          {primary}<ArrowRight aria-hidden="true" size={22} />
        </button>
      </div>

      <div className="execution-secondary">
        {row && !done && !singleItem && (
          <button onClick={() => onAction({ type: 'complete_row' })} type="button">Concluir a carreira inteira</button>
        )}
        {done && (
          <button onClick={() => onAction({ type: cursor.type === 'row' ? 'uncomplete_row' : 'uncomplete_guidance' })} type="button">
            Desmarcar como concluída
          </button>
        )}
      </div>
    </div>
  )
}
