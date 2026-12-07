import { CONTENT_LIMITS } from '../../../domain/recipeContent'
import type { useGuidanceStepForm } from './useGuidanceStepForm'

export function GuidanceStepFields({ form }: { form: ReturnType<typeof useGuidanceStepForm> }) {
  const { errors } = form
  return (
    <>
      <div className="form-field">
        <label htmlFor="step-text">Orientação <span aria-hidden="true" className="field-required">*</span></label>
        <textarea aria-invalid={Boolean(errors.text)} data-autofocus id="step-text" maxLength={CONTENT_LIMITS.guidanceText} onChange={(event) => form.setText(event.target.value)} placeholder="Ex.: Coloque os olhos entre a 10ª e a 11ª carreira." required rows={3} value={form.text} />
        {errors.text && <small className="field-error">{errors.text}</small>}
      </div>
      <label className="check-field">
        <input checked={form.requiresCompletion} onChange={(event) => form.setRequiresCompletion(event.target.checked)} type="checkbox" />
        Precisa ser marcada como feita durante a execução
      </label>
    </>
  )
}
