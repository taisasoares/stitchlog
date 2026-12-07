import { formatInstructions, type GlossaryEntry } from '../../../domain/recipeContent'
import { buildInstructions, type DraftErrors, type InstructionDraft } from './instructionDrafts'
import { InstructionList } from './InstructionList'

interface Props {
  drafts: InstructionDraft[]
  errors: DraftErrors
  glossary: GlossaryEntry[]
  onChange: (drafts: InstructionDraft[]) => void
  onNewStitch?: (draftKey: string) => void
}

export function InstructionsEditor({ drafts, errors, glossary, onChange, onNewStitch }: Props) {
  const preview = formatInstructions(buildInstructions(drafts).instructions, glossary)
  return (
    <fieldset className="instructions-editor" id="step-instructions" tabIndex={-1}>
      <legend>Instruções <span aria-hidden="true" className="field-required">*</span></legend>
      <InstructionList drafts={drafts} errors={errors} glossary={glossary} onChange={onChange} onNewStitch={onNewStitch} prefix="" />
      <p className="instruction-preview">
        <strong>Prévia:</strong>{' '}
        <output aria-live="polite">{preview || 'as instruções aparecem aqui'}</output>
      </p>
    </fieldset>
  )
}
