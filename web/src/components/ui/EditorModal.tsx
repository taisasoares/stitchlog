import { useId, type FormEvent, type ReactNode } from 'react'
import { Dialog, DialogCloseButton } from './Dialog'

interface EditorModalProps {
  children: ReactNode
  kicker: string
  onClose: () => void
  onSubmit: () => void
  open: boolean
  submitDisabled?: boolean
  submitLabel: string
  title: string
}

export function EditorModal({
  children,
  kicker,
  onClose,
  onSubmit,
  open,
  submitDisabled = false,
  submitLabel,
  title,
}: EditorModalProps) {
  const titleId = useId()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const badNumber = Array.from(event.currentTarget.querySelectorAll('input'))
      .find((input) => input.validity.badInput)
    if (badNumber) {
      badNumber.reportValidity()
      return
    }
    onSubmit()
  }

  return (
    <Dialog
      className="editor-modal"
      labelledBy={titleId}
      onClose={onClose}
      onOpen={(dialog) => dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()}
      open={open}
    >
      {open && (
        <form noValidate onSubmit={handleSubmit}>
          <div className="editor-modal-heading">
            <div>
              <p className="details-section-kicker">{kicker}</p>
              <h2 id={titleId}>{title}</h2>
            </div>
            <DialogCloseButton label="Fechar" onClick={onClose} />
          </div>
          {children}
          <div className="dialog-actions">
            <button className="secondary-action" onClick={onClose} type="button">Cancelar</button>
            <button className="primary-button" disabled={submitDisabled} type="submit">{submitLabel}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
