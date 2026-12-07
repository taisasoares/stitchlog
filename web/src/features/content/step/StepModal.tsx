import { useState } from 'react'
import { EditorModal } from '../../../components/ui/EditorModal'
import { CONTENT_LIMITS, newKey, type GlossaryEntry, type Step } from '../../../domain/recipeContent'
import { GlossaryModal } from '../GlossaryModal'
import { BlockStepFields } from './BlockStepFields'
import { GuidanceStepFields } from './GuidanceStepFields'
import { RowStepFields } from './RowStepFields'
import { useBlockStepForm } from './useBlockStepForm'
import { useGuidanceStepForm } from './useGuidanceStepForm'
import { useRowStepForm } from './useRowStepForm'

interface Props {
  firstRow: number | null
  glossary: GlossaryEntry[]
  insideBlock: boolean
  onAddGlossary: (entry: GlossaryEntry) => void
  onClose: () => void
  onSave: (step: Step) => void
  sectionName: string
  step?: Step
}

const TITLES = { row: 'Editar carreira', guidance: 'Editar orientação', row_block: 'Editar bloco' }
const KINDS = [['row', 'Carreira'], ['guidance', 'Orientação'], ['row_block', 'Bloco']] as const

export function StepModal(props: Props) {
  const { firstRow, glossary, insideBlock, onAddGlossary, onClose, onSave, sectionName, step } = props
  const [kind, setKind] = useState<Step['kind']>(step?.kind ?? 'row')
  const [note, setNote] = useState(step?.note ?? '')
  const [stitchFor, setStitchFor] = useState<string | null>(null)
  const forms = {
    row: useRowStepForm(step?.kind === 'row' ? step : undefined, firstRow),
    guidance: useGuidanceStepForm(step?.kind === 'guidance' ? step : undefined),
    row_block: useBlockStepForm(step?.kind === 'row_block' ? step : undefined),
  }

  function changeKind(next: Step['kind']) {
    setKind(next)
    forms.row.setUntilMode(false)
    forms.row_block.setUntilMode(false)
    forms.guidance.clear()
  }

  function submit() {
    const built = forms[kind].build({ key: step?.key ?? newKey(), note: note.trim() || null })
    if (built) onSave(built)
  }

  return (
    <>
      <EditorModal
        kicker={sectionName}
        onClose={onClose}
        onSubmit={submit}
        open
        submitLabel={step ? 'Concluir edição' : insideBlock ? 'Adicionar ao bloco' : 'Adicionar à seção'}
        title={step ? TITLES[step.kind] : 'Adicionar etapa'}
      >
        {!step && (
          <fieldset className="kind-switch">
            <legend className="visually-hidden">Tipo de etapa</legend>
            {KINDS.filter(([value]) => !(insideBlock && value === 'row_block')).map(([value, label]) => (
              <label key={value}>
                <input checked={kind === value} name="step-kind" onChange={() => changeKind(value)} type="radio" value={value} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        )}

        {kind === 'row' && (
          <RowStepFields firstRow={firstRow} form={forms.row} glossary={glossary} insideBlock={insideBlock} onNewStitch={setStitchFor} />
        )}
        {kind === 'row_block' && <BlockStepFields form={forms.row_block} />}
        {kind === 'guidance' && <GuidanceStepFields form={forms.guidance} />}

        <div className="form-field">
          <label htmlFor="step-note">Observações <span>(opcional)</span></label>
          <textarea id="step-note" maxLength={CONTENT_LIMITS.note} onChange={(event) => setNote(event.target.value)} rows={2} value={note} />
        </div>
      </EditorModal>

      {stitchFor !== null && (
        <GlossaryModal
          glossary={glossary}
          onClose={() => setStitchFor(null)}
          onSave={(entry) => {
            onAddGlossary(entry)
            forms.row.selectGlossaryStitch(stitchFor, entry.key)
            setStitchFor(null)
          }}
        />
      )}
    </>
  )
}
