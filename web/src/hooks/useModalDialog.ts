import { useEffect, useLayoutEffect, useRef } from 'react'

export function useModalDialog(open: boolean, onOpen?: (dialog: HTMLDialogElement) => void) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onOpenRef = useRef(onOpen)

  useEffect(() => {
    onOpenRef.current = onOpen
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      onOpenRef.current?.(dialog)
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    return () => dialog?.close()
  }, [])

  return dialogRef
}
