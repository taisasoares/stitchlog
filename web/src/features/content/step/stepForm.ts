import { useState } from 'react'

export function useStepErrors<Field extends string>() {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})

  function fail(next: Partial<Record<Field, string>>): boolean {
    setErrors(next)
    const field = Object.entries(next).find(([, message]) => message)?.[0]
    if (field) document.getElementById(`step-${field}`)?.focus()
    return Boolean(field)
  }

  return { errors, fail, clear: () => setErrors({}) }
}

export interface StepCommon {
  key: string
  note: string | null
}

export const CONDITION_REQUIRED = 'Descreva a condição para parar de repetir.'
