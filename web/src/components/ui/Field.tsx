import { useId, type InputHTMLAttributes } from 'react'
import { PasswordInput } from './PasswordInput'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  error?: string
  help?: string
  label: string
}

export function Field({ error, help, label, type, ...input }: Props) {
  const id = useId()
  const messageId = `${id}-message`
  const inputProps = {
    ...input,
    'aria-describedby': error || help ? messageId : undefined,
    'aria-invalid': Boolean(error),
    id,
  }
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {type === 'password'
        ? <PasswordInput {...inputProps} />
        : <input {...inputProps} type={type} />}
      {error
        ? <small className="field-error" id={messageId} role="alert">{error}</small>
        : help && <small className="field-help" id={messageId}>{help}</small>}
    </div>
  )
}
