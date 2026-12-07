import type { ReactNode } from 'react'
import type { GlossaryEntry, SectionNumbering, Step } from '../../domain/recipeContent'
import { SortableList } from '../../components/ui/SortableList'
import { StepSummary } from './StepSummary'

export interface StepEditing {
  getLabel: (step: Step) => string
  onReorder: (blockKey: string | undefined, steps: Step[]) => void
  renderActions: (step: Step, blockKey: string | undefined) => ReactNode
}

interface Props {
  blockKey?: string
  editing?: StepEditing
  glossary: GlossaryEntry[]
  numbering: SectionNumbering
  steps: Step[]
}

export function StepList({ blockKey, editing, glossary, numbering, steps }: Props) {
  function renderStep(step: Step) {
    return (
      <>
        <StepSummary glossary={glossary} numbering={numbering} step={step} />
        {editing?.renderActions(step, blockKey)}
        {step.kind === 'row_block' && (
          <div className="content-block-steps">
            {editing && !step.steps.some((child) => child.kind === 'row') && (
              <p className="content-section-empty">Adicione ao menos uma carreira ao bloco para poder salvar.</p>
            )}
            {step.steps.length > 0 && (
              <StepList
                blockKey={step.key}
                editing={editing}
                glossary={glossary}
                numbering={numbering}
                steps={step.steps}
              />
            )}
          </div>
        )}
      </>
    )
  }

  if (editing) {
    return (
      <SortableList<Step>
        className="content-steps"
        getId={(step) => step.key}
        getLabel={editing.getLabel}
        items={steps}
        onReorder={(next) => editing.onReorder(blockKey, next)}
        renderItem={renderStep}
      />
    )
  }
  return (
    <ol className="content-steps">
      {steps.map((step) => <li key={step.key}>{renderStep(step)}</li>)}
    </ol>
  )
}
