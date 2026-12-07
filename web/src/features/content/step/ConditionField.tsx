import { CONTENT_LIMITS } from '../../../domain/recipeContent'

interface Props {
  error?: string
  onChange: (condition: string) => void
  value: string
}

export function ConditionField({ error, onChange, value }: Props) {
  return (
    <>
      <label htmlFor="step-condition">Condição <span aria-hidden="true" className="field-required">*</span></label>
      <input aria-invalid={Boolean(error)} id="step-condition" maxLength={CONTENT_LIMITS.condition} onChange={(event) => onChange(event.target.value)} placeholder="Ex.: atingir 20 cm" required value={value} />
      {error && <small className="field-error">{error}</small>}
    </>
  )
}
