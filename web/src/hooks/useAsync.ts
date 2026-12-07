import { useCallback, useEffect, useRef, useState } from 'react'
import { getApiErrorMessage } from '../services/apiClient'

type Key = string | number | null

export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>, key: Key) {
  const [state, setState] = useState<{ key: Key; data?: T; error?: string } | null>(null)
  const loadRef = useRef(load)

  useEffect(() => { loadRef.current = load })

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    loadRef.current(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setState({ key, data }) })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setState({ key, error: getApiErrorMessage(requestError) })
      })
    return () => controller.abort()
  }, [key])

  const setData = useCallback((update: (data: T | undefined) => T) => {
    setState((current) => current && { ...current, data: update(current.data) })
  }, [])

  const current = state && state.key === key ? state : null
  return {
    data: current?.data,
    error: current?.error ?? '',
    loading: key !== null && !current,
    setData,
  }
}
