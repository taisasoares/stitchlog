import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import type { ExecutionAction, TrackedExecution } from '../../../domain/execution'
import { getApiErrorCode, getApiErrorMessage } from '../../../services/apiClient'
import { getExecutionState, sendExecutionAction } from '../../../services/executionsApi'

export function useTrackedExecution(executionId: number) {
  const [state, setState] = useState<TrackedExecution | null>(null)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const latest = useRef<TrackedExecution | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)
  const [celebration, setCelebration] = useState(0)

  const show = useCallback((next: TrackedExecution) => {
    latest.current = next
    setState(next)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getExecutionState(executionId, controller.signal)
      .then(show)
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setLoadError(getApiErrorMessage(requestError))
      })
    return () => controller.abort()
  }, [executionId, show])

  async function send(action: ExecutionAction) {
    try {
      const wasCompleted = latest.current!.completed
      const next = await sendExecutionAction(executionId, latest.current!.revision, action)
      show(next)
      if (!wasCompleted && next.completed) {
        setCelebration((value) => value + 1)
      }
    } catch (requestError) {
      if (getApiErrorCode(requestError) === 'EXECUTION_REVISION_CONFLICT') {
        toast.info('O andamento mudou em outro lugar. Mostrando a posição mais recente; repita o toque se precisar.')
        await getExecutionState(executionId).then(show)
          .catch((reloadError: unknown) => toast.error(getApiErrorMessage(reloadError)))
      } else {
        toast.error(getApiErrorMessage(requestError))
      }
    }
  }

  function act(action: ExecutionAction): Promise<void> {
    if (!latest.current || inFlight.current) return Promise.resolve()
    setSaving(true)
    inFlight.current = send(action).finally(() => {
      inFlight.current = null
      setSaving(false)
    })
    return inFlight.current
  }

  async function actWhenFree(action: ExecutionAction) {
    while (inFlight.current) await inFlight.current
    await act(action)
  }

  return {
    state,
    loadError,
    saving,
    celebration,
    endCelebration: () => setCelebration(0),
    onAction: (action: ExecutionAction) => void act(action),
    onConfirmedAction: actWhenFree,
  }
}
