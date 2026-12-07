import { ConditionField } from './ConditionField'
import type { useBlockStepForm } from './useBlockStepForm'

export function BlockStepFields({ form }: { form: ReturnType<typeof useBlockStepForm> }) {
  const { errors } = form
  return (
    <>
      <p className="field-help">Uma sequência de carreiras que se repete. Depois de criar o bloco, use o “+” dele para incluir as carreiras.</p>
      <label className="check-field">
        <input checked={form.untilMode} onChange={(event) => form.setUntilMode(event.target.checked)} type="checkbox" />
        Repetir até atingir uma condição
      </label>
      {form.untilMode ? (
        <div className="form-field">
          <ConditionField error={errors.condition} onChange={form.setCondition} value={form.condition} />
        </div>
      ) : (
        <div className="form-field">
          <label htmlFor="step-passes">Feito quantas vezes no total <span aria-hidden="true" className="field-required">*</span></label>
          <input aria-describedby="step-passes-help" aria-invalid={Boolean(errors.passes)} data-autofocus id="step-passes" inputMode="numeric" min="1" onChange={(event) => form.setPasses(event.target.value)} type="number" value={form.passes} />
          <small className="field-help" id="step-passes-help">“Repita mais 2 vezes” são 3.</small>
          {errors.passes && <small className="field-error">{errors.passes}</small>}
        </div>
      )}
    </>
  )
}
