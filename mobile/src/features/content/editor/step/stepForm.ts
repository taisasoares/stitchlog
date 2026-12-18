import { useState } from 'react';

export function useStepErrors<Field extends string>() {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  function fail(next: Partial<Record<Field, string>>): boolean {
    setErrors(next);
    return Object.values(next).some(Boolean);
  }

  return { errors, fail, clear: () => setErrors({}) };
}

export interface StepCommon {
  key: string;
  note: string | null;
}

export const CONDITION_REQUIRED = 'Descreva a condição para parar de repetir.';
