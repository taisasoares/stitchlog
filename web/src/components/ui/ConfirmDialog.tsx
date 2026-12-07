import { AlertTriangle, LoaderCircle } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Dialog, DialogCloseButton } from './Dialog'

interface ConfirmDialogProps {
  confirmLabel: string
  description: string
  onClose: () => void
  onConfirm: () => Promise<void>
  open: boolean
  pendingLabel?: string
  title: string
  tone?: 'danger' | 'default'
}

export function ConfirmDialog({
  confirmLabel,
  description,
  onClose,
  onConfirm,
  open,
  pendingLabel = 'Excluindo…',
  title,
  tone = 'danger',
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const [submitting, setSubmitting] = useState(false)
  async function confirm() {
    setSubmitting(true)
    try {
      await onConfirm()
      onClose()
    } catch {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      busy={submitting}
      className="confirm-dialog"
      describedBy={descriptionId}
      labelledBy={titleId}
      onClose={onClose}
      onOpen={() => {
        setSubmitting(false)
        window.requestAnimationFrame(() => cancelRef.current?.focus())
      }}
      open={open}
    >
      <div className="confirm-dialog-content">
        <div className="confirm-dialog-heading">
          <span aria-hidden="true"><AlertTriangle size={22} strokeWidth={2} /></span>
          <div>
            <h2 id={titleId}>{title}</h2>
            <p id={descriptionId}>{description}</p>
          </div>
          <DialogCloseButton disabled={submitting} label="Fechar confirmação" onClick={onClose} />
        </div>
        <div className="dialog-actions">
          <button
            className="secondary-action"
            disabled={submitting}
            onClick={onClose}
            ref={cancelRef}
            type="button"
          >
            Cancelar
          </button>
          <button className={tone === 'danger' ? 'danger-button danger-confirm' : 'primary-button'} disabled={submitting} onClick={() => void confirm()} type="button">
            {submitting && <LoaderCircle aria-hidden="true" className="spin-icon" size={18} />}
            {submitting ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
