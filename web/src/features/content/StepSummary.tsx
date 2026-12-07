import {
  conditionText,
  formatInstructions,
  rowLabel,
  rowsPerPass,
  type GlossaryEntry,
  type Instruction,
  type SectionNumbering,
  type Step,
} from '../../domain/recipeContent'
import { ContentNote } from './ContentNote'

interface Props {
  glossary: GlossaryEntry[]
  numbering: SectionNumbering
  step: Step
}

function instructionNotes(
  instructions: Instruction[],
  glossary: GlossaryEntry[],
): Array<{ key: string; text: string }> {
  return instructions.flatMap((instruction) => [
    ...(instruction.note
      ? [{ key: instruction.key, text: `${formatInstructions([instruction], glossary)}: ${instruction.note}` }]
      : []),
    ...(instruction.kind === 'group' ? instructionNotes(instruction.instructions, glossary) : []),
  ])
}

export function StepSummary({ glossary, numbering, step }: Props) {
  return (
    <div className={`content-step-copy${step.kind === 'guidance' ? ` content-guidance${step.requiresCompletion ? ' is-action' : ''}` : ''}`}>
      {step.kind === 'guidance' && (
        <>
          <p className="step-label">Orientação</p>
          <p className="content-step-text">{step.text}</p>
        </>
      )}
      {step.kind === 'row' && (
        <>
          <p className="step-label">{rowLabel(numbering.ranges.get(step.key))}</p>
          <p className="content-step-text">{formatInstructions(step.instructions, glossary)}</p>
          {instructionNotes(step.instructions, glossary).map((note) => (
            <ContentNote key={note.key} text={note.text} />
          ))}
          {step.until && <p className="content-step-meta">Repetir até: {conditionText(step.until)}</p>}
          {step.expectedStitches !== null && (
            <p className="content-step-meta">
              Total: {step.expectedStitches} {step.expectedStitches === 1 ? 'ponto' : 'pontos'}
              {step.rowCount !== 1 && ' em cada carreira'}
            </p>
          )}
        </>
      )}
      {step.kind === 'row_block' && (
        <>
          <p className="step-label">
            {rowsPerPass(step) === 0 ? 'Bloco sem carreiras' : rowLabel(numbering.ranges.get(step.key))}
          </p>
          <p className="content-step-text">
            Bloco de carreiras, {step.repeat.mode === 'fixed' ? `feito ${step.repeat.count}x` : `repetido até: ${conditionText(step.repeat.condition)}`}
          </p>
          {rowsPerPass(step) > 0 && (
            <p className="content-step-meta">As carreiras do bloco mostram a numeração da primeira passagem.</p>
          )}
        </>
      )}
      {step.note && <ContentNote text={step.note} />}
    </div>
  )
}
