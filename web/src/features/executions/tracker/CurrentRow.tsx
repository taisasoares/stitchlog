import { Check } from 'lucide-react'
import { formatInstruction, rowPointer, type ExecutionAction, type TrackedExecution } from '../../../domain/execution'
import {
  conditionText,
  resolveStitch,
  type GlossaryEntry,
  type RowStep,
} from '../../../domain/recipeContent'
import { ContentNote } from '../../content/ContentNote'

interface Props {
  completed: boolean
  glossary: GlossaryEntry[]
  onAction: (action: ExecutionAction) => void
  row: TrackedExecution['row']
  step: RowStep
}

export function CurrentRow({ completed, glossary, onAction, row, step }: Props) {
  const pointer = rowPointer(step, row)
  const { instruction, now } = pointer
  const meaning = resolveStitch(now, glossary)
  const group = instruction.kind === 'group' ? instruction : null
  const groupDone = group ? row?.groups[group.key] : undefined
  const parts = step.instructions.length > 1 || group

  return (
    <>
      {parts && (
        <ol aria-label="Instruções da carreira" className="execution-parts">
          {step.instructions.map((item) => (
            <li aria-current={item.key === instruction.key && !completed ? 'step' : undefined} key={item.key}>
              {formatInstruction(item, glossary)}
            </li>
          ))}
        </ol>
      )}

      <div className="execution-now" aria-live="polite">
        <small>{completed ? 'Carreira concluída' : 'Agora'}</small>
        <p className="execution-now-text">{formatInstruction(now, glossary)}</p>
        {meaning && <p className="execution-now-meaning">{meaning.name}{meaning.definition && `: ${meaning.definition}`}</p>}
        {group && !completed && (
          <p className="execution-repetition">
            Repetição {pointer.repetition}
            {group.repeat.mode === 'fixed'
              ? ` de ${group.repeat.count}`
              : `, até ${conditionText(group.repeat.condition)}`}
            {group.samePoint && ' · no mesmo ponto de base'}
          </p>
        )}
      </div>

      {group?.repeat.mode === 'until' && !completed && (
        groupDone?.conditionMet ? (
          <button className="secondary-action" onClick={() => onAction({ type: 'reopen_condition', scope: 'instructions', instructionKey: group.key })} type="button">
            Continuar repetindo estas instruções
          </button>
        ) : (
          <button className="execution-condition" onClick={() => onAction({ type: 'end_condition', scope: 'instructions' })} type="button">
            <Check aria-hidden="true" size={20} />Já atingi: {conditionText(group.repeat.condition)}
          </button>
        )
      )}

      {now.note && <ContentNote text={now.note} />}
      {group?.note && <ContentNote text={group.note} />}
      {step.note && <ContentNote text={step.note} />}
      {step.expectedStitches !== null && (
        <p className="execution-total">
          <span>Ao fim da carreira</span>
          <strong>{step.expectedStitches} {step.expectedStitches === 1 ? 'ponto' : 'pontos'}</strong>
        </p>
      )}
    </>
  )
}
