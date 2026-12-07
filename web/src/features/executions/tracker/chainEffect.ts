import {
  occurrenceKey,
  rowPointer,
  type ExecutionAction,
  type StepPlace,
  type TrackedExecution,
} from '../../../domain/execution'

export interface ChainEffect {
  kind: 'complete' | 'uncomplete'
  count: number
}

function completesCurrent(action: ExecutionAction, state: TrackedExecution, { step }: StepPlace): boolean {
  const cursor = state.cursor!
  if (cursor.completed) return false
  if (action.type === 'complete_row' || action.type === 'complete_guidance') return true
  if (cursor.type === 'guidance') return action.type === 'advance' && cursor.requiresCompletion
  if (step.kind !== 'row') return false

  const { instruction, isLast, now, repetition } = rowPointer(step, state.row)
  const atLastInstruction = instruction === step.instructions[step.instructions.length - 1]
  if (action.type === 'end_condition') return action.scope === 'instructions' && atLastInstruction
  if (action.type !== 'advance') return false
  if (isLast) return true
  if (!atLastInstruction || instruction.kind !== 'group') return false
  const group = state.row?.groups[instruction.key]
  return Boolean(group?.conditionMet) && repetition >= group!.repetitions
    && now === instruction.instructions[instruction.instructions.length - 1]
}

export function chainEffect(action: ExecutionAction, state: TrackedExecution, place: StepPlace): ChainEffect | null {
  const { cursor, occurrences } = state
  if (!cursor) return null
  const uncompletes = cursor.completed
    && (action.type === 'uncomplete_row' || action.type === 'uncomplete_guidance')
  if (!uncompletes && !completesCurrent(action, state, place)) return null

  const unit = occurrences.filter((item) => item.sectionKey === cursor.sectionKey && item.unit === cursor.unit)
  const index = unit.findIndex((item) => occurrenceKey(item) === occurrenceKey(cursor))
  const affected = (uncompletes ? unit.slice(index + 1) : unit.slice(0, index))
    .filter((item) => item.type === 'row' || item.requiresCompletion)
    .filter((item) => item.completed === uncompletes)
  return affected.length > 0 ? { kind: uncompletes ? 'uncomplete' : 'complete', count: affected.length } : null
}
