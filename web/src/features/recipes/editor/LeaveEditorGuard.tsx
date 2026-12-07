import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { useBlocker, type BlockerFunction } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'

interface Props {
  allowRef: RefObject<boolean>
  dirty: boolean
}

export function LeaveEditorGuard({ allowRef, dirty }: Props) {
  const blocker = useBlocker(useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) => (
      dirty && !allowRef.current && currentLocation.pathname !== nextLocation.pathname
    ),
    [allowRef, dirty],
  ))

  const leavingRef = useRef(false)
  const { keepWork } = useAuth()

  useEffect(() => (dirty ? keepWork() : undefined), [dirty, keepWork])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return (
    <ConfirmDialog
      confirmLabel="Sair sem salvar"
      description="As alterações que ainda não foram salvas serão perdidas."
      onClose={() => { if (!leavingRef.current && blocker.state === 'blocked') blocker.reset() }}
      onConfirm={async () => {
        if (blocker.state !== 'blocked') return
        leavingRef.current = true
        blocker.proceed()
      }}
      open={blocker.state === 'blocked'}
      pendingLabel="Saindo…"
      title="Sair sem salvar?"
    />
  )
}
