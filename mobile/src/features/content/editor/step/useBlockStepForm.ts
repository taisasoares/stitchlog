import { useState } from 'react';
import { CONTENT_LIMITS, type Repeat, type RowBlockStep, type Step } from '@web/domain/recipeContent';
import { integerIn } from '@web/domain/number';

import { CONDITION_REQUIRED, useStepErrors, type StepCommon } from './stepForm';

export function useBlockStepForm(block: RowBlockStep | undefined) {
  const [untilMode, setUntilMode] = useState(block?.repeat.mode === 'until');
  const [condition, setCondition] = useState(block?.repeat.mode === 'until' ? block.repeat.condition : '');
  const [passes, setPasses] = useState(block?.repeat.mode === 'fixed' ? String(block.repeat.count) : '');
  const { errors, fail, clear } = useStepErrors<'condition' | 'passes'>();

  function build(common: StepCommon): Step | null {
    const invalid = fail({
      condition: untilMode && !condition.trim() ? CONDITION_REQUIRED : undefined,
      passes:
        untilMode || integerIn(passes, 1, CONTENT_LIMITS.repeatCount) !== null
          ? undefined
          : `Informe quantas vezes o bloco é feito, de 1 a ${CONTENT_LIMITS.repeatCount}.`,
    });
    if (invalid) return null;
    const repeat: Repeat = untilMode ? { mode: 'until', condition: condition.trim() } : { mode: 'fixed', count: Number(passes) };
    return { steps: [], ...block, ...common, kind: 'row_block', repeat };
  }

  return {
    untilMode,
    setUntilMode: (value: boolean) => {
      setUntilMode(value);
      clear();
    },
    condition,
    setCondition,
    passes,
    setPasses,
    errors,
    build,
  };
}
