import { LoaderCircle, Plus } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { getApiErrorMessage } from '../../services/apiClient'
import { Dialog, DialogCloseButton } from './Dialog'

interface CreateOptionDialogProps {
  description?: string
  initialName?: string
  label: string
  masculine?: boolean
  maxLength: number
  onClose: () => void
  onCreate: (name: string) => Promise<void>
  open: boolean
}

export function CreateOptionDialog({
  description,
  initialName,
  label,
  masculine = false,
  maxLength,
  onClose,
  onCreate,
  open,
}: CreateOptionDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const renaming = initialName !== undefined
  const title = renaming ? `Renomear ${label}` : `Adicionar ${masculine ? 'novo' : 'nova'} ${label}`

  function reset() {
    setName(initialName ?? '')
    setError('')
    setSaving(false)
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedName = name.trim()
    if (!normalizedName) {
      setError(`Informe o nome ${masculine ? 'do' : 'da'} ${label}.`)
      inputRef.current?.focus()
      return
    }

    setSaving(true)
    setError('')
    try {
      await onCreate(normalizedName)
      onClose()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      busy={saving}
      className="create-option-dialog"
      labelledBy={`create-${label}-title`}
      onClose={onClose}
      onOpen={reset}
      open={open}
    >
      <form onSubmit={handleSubmit}>
        <div className="dialog-heading">
          <span aria-hidden="true"><Plus size={20} strokeWidth={2.2} /></span>
          <div>
            <h2 id={`create-${label}-title`}>{title}</h2>
            <p>{description ?? `${masculine ? 'Ele' : 'Ela'} ficará disponível imediatamente neste formulário.`}</p>
          </div>
          <DialogCloseButton disabled={saving} label={`Fechar cadastro de ${label}`} onClick={onClose} />
        </div>
        <div className="form-field">
          <label htmlFor={`new-${label}-name`}>Nome <span aria-hidden="true" className="field-required">*</span></label>
          <input
            aria-describedby={error ? `new-${label}-error` : undefined}
            aria-invalid={Boolean(error)}
            autoComplete="off"
            id={`new-${label}-name`}
            maxLength={maxLength}
            onChange={(event) => { setName(event.target.value); setError('') }}
            ref={inputRef}
            required
            value={name}
          />
          {error && <small className="field-error" id={`new-${label}-error`}>{error}</small>}
        </div>
        <div className="dialog-actions">
          <button className="secondary-action" disabled={saving} onClick={onClose} type="button">Cancelar</button>
          <button className="primary-button" disabled={saving} type="submit">
            {saving && <LoaderCircle aria-hidden="true" className="spin-icon" size={18} />}
            {renaming
              ? saving ? 'Salvando…' : 'Salvar'
              : saving ? 'Adicionando…' : `Adicionar ${label}`}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
