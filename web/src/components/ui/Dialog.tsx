import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useModalDialog } from '../../hooks/useModalDialog'

interface Props {
  busy?: boolean
  children: ReactNode
  className: string
  describedBy?: string
  labelledBy: string
  onClose: () => void
  onOpen?: (dialog: HTMLDialogElement) => void
  open: boolean
}

export function Dialog({ busy = false, children, className, describedBy, labelledBy, onClose, onOpen, open }: Props) {
  const dialogRef = useModalDialog(open, onOpen)
  return (
    <dialog
      aria-describedby={describedBy}
      aria-labelledby={labelledBy}
      className={className}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onClose={() => {
        if (!open || dialogRef.current?.open) return
        if (busy) dialogRef.current?.showModal()
        else onClose()
      }}
      ref={dialogRef}
    >
      {children}
    </dialog>
  )
}

export function DialogCloseButton({ disabled, label, onClick }: { disabled?: boolean; label: string; onClick: () => void }) {
  return (
    <button aria-label={label} className="dialog-close" disabled={disabled} onClick={onClick} type="button">
      <X aria-hidden="true" size={20} />
    </button>
  )
}
