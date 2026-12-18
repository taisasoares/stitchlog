import { rowPointer, type StepPlace, type TrackedExecution } from '../../../domain/execution'
import { numberSection } from '../../../domain/recipeContent'

function conditionalLoop({ block, step }: StepPlace) {
  if (block?.repeat.mode === 'until') return { stepKey: block.key, condition: block.repeat.condition }
  if (step.kind === 'row' && step.until !== null) return { stepKey: step.key, condition: step.until }
  return null
}

export function describePosition(place: StepPlace, state: TrackedExecution) {
  const cursor = state.cursor!
  const { block, section, step } = place

  const closed = new Map(state.loops.filter((loop) => loop.unit === cursor.unit && loop.ended)
    .map((loop) => [loop.stepKey, loop.rounds]))
  const found = conditionalLoop(place)
  const loop = found && { ...found, ended: closed.has(found.stepKey) }

  const blockText = block && (block.repeat.mode === 'fixed'
    ? `bloco: passagem ${cursor.pass} de ${block.repeat.count}`
    : `bloco: passagem ${cursor.pass}`)
  const context = [section.name, section.units > 1 && `Unidade ${cursor.unit} de ${section.units}`]
    .filter(Boolean).join('\n') + (blockText ? ` (${blockText})` : '')

  const row = step.kind === 'row' && cursor.type === 'row' ? step : null
  const pointer = row ? rowPointer(row, state.row) : null
  const done = cursor.completed

  let primary = 'Feito, próxima instrução'
  if (cursor.type === 'guidance') primary = cursor.requiresCompletion && !done ? 'Marcar como feito' : 'Continuar'
  else if (pointer?.isLast) primary = done ? 'Continuar' : 'Concluir carreira'

  return {
    context,
    done,
    loop,
    primary,
    row,
    singleItem: pointer !== null && pointer.isFirst && pointer.isLast,
    totalRows: numberSection(section, closed).totalRows,
  }
}
