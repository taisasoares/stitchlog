import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

const values = new Map<string, unknown>()

export function useHistoryEntryState<T>(name: string, initial: T) {
  const id = `${useLocation().key}|${name}`
  const [value, setValue] = useState<T>(() => (values.has(id) ? values.get(id) as T : initial))

  useEffect(() => { values.set(id, value) }, [id, value])

  return [value, setValue] as const
}
