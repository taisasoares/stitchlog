import { CONTENT_LIMITS, type GlossaryEntry } from '../../../domain/recipeContent'
import { InstructionsEditor } from '../instructions/InstructionsEditor'
import { ConditionField } from './ConditionField'
import type { useRowStepForm } from './useRowStepForm'

interface Props {
  firstRow: number | null
  form: ReturnType<typeof useRowStepForm>
  glossary: GlossaryEntry[]
  insideBlock: boolean
  onNewStitch: (draftKey: string) => void
}

export function RowStepFields({ firstRow, form, glossary, insideBlock, onNewStitch }: Props) {
  const { errors } = form
  return (
    <>
      {!insideBlock && (
        <label className="check-field">
          <input checked={form.untilMode} onChange={(event) => form.setUntilMode(event.target.checked)} type="checkbox" />
          Repetir esta carreira até atingir uma condição
        </label>
      )}
      <div className="resource-form-grid row-form-grid">
        <div className="form-field">
          {form.untilMode ? <ConditionField error={errors.condition} onChange={form.setCondition} value={form.condition} /> : (
            <>
              <label htmlFor="step-rows">
                {firstRow === null ? 'Quantidade de carreiras iguais' : `${firstRow}ª Carreira, até a`} <span>(opcional)</span>
              </label>
              <input
                aria-describedby="step-rows-help"
                aria-invalid={Boolean(errors.rows)}
                id="step-rows"
                inputMode="numeric"
                min={firstRow ?? 1}
                onChange={(event) => form.setRows(event.target.value)}
                placeholder={firstRow === null ? '1' : `Ex.: ${firstRow + 4}`}
                type="number"
                value={form.rows}
              />
              <small className="field-help" id="step-rows-help">
                {firstRow === null
                  ? 'A numeração depende de uma repetição anterior.'
                  : 'Preencha só para carreiras iguais em sequência. A numeração é automática.'}
              </small>
              {errors.rows && <small className="field-error">{errors.rows}</small>}
            </>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="step-stitches">Quantidade total de pontos da Carreira <span>(opcional)</span></label>
          <input aria-invalid={Boolean(errors.stitches)} id="step-stitches" inputMode="numeric" min="0" onChange={(event) => form.setStitches(event.target.value)} placeholder="Ex.: 66" type="number" value={form.stitches} />
          {errors.stitches && <small className="field-error">{errors.stitches}</small>}
        </div>
      </div>
      <InstructionsEditor
        drafts={form.drafts}
        errors={form.draftErrors}
        glossary={glossary}
        onChange={form.changeDrafts}
        onNewStitch={glossary.length < CONTENT_LIMITS.glossaryEntries ? onNewStitch : undefined}
      />
      {errors.instructions && <small className="field-error">{errors.instructions}</small>}
    </>
  )
}
