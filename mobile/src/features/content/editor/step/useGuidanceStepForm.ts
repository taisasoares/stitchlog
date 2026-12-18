import { useState } from 'react';
import type { GuidanceStep, Step } from '@web/domain/recipeContent';

import { useStepErrors, type StepCommon } from './stepForm';

export function useGuidanceStepForm(guidance: GuidanceStep | undefined) {
  const [text, setText] = useState(guidance?.text ?? '');
  const [requiresCompletion, setRequiresCompletion] = useState(guidance?.requiresCompletion ?? true);
  const { errors, fail, clear } = useStepErrors<'text'>();

  function build(common: StepCommon): Step | null {
    if (fail({ text: text.trim() ? undefined : 'Escreva a orientação.' })) return null;
    return { ...guidance, ...common, kind: 'guidance', text: text.trim(), requiresCompletion };
  }

  return { text, setText, requiresCompletion, setRequiresCompletion, errors, build, clear };
}
