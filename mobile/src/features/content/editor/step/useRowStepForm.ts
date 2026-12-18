import { useState } from 'react';
import { CONTENT_LIMITS, type RowStep, type Step } from '@web/domain/recipeContent';
import { integerIn } from '@web/domain/number';
import { buildInstructions, newDraft, toDraft, updateDraft, type DraftErrors, type InstructionDraft } from '@web/features/content/instructions/instructionDrafts';

import { CONDITION_REQUIRED, useStepErrors, type StepCommon } from './stepForm';

export function useRowStepForm(row: RowStep | undefined, firstRow: number | null) {
  const [untilMode, setUntilMode] = useState(Boolean(row?.until));
  const [condition, setCondition] = useState(row?.until ?? '');
  const [rows, setRows] = useState(() => {
    if (!row?.rowCount || row.rowCount === 1) return '';
    return String(firstRow === null ? row.rowCount : firstRow + row.rowCount - 1);
  });
  const [drafts, setDrafts] = useState(() => (row ? row.instructions.map(toDraft) : [newDraft('stitch')]));
  const [draftErrors, setDraftErrors] = useState<DraftErrors>({});
  const [stitches, setStitches] = useState(row?.expectedStitches?.toString() ?? '');
  const { errors, fail, clear } = useStepErrors<'rows' | 'condition' | 'instructions' | 'stitches'>();

  function rowCount(): number | null {
    if (!rows) return 1;
    const value = Number(rows);
    const count = firstRow === null ? value : value - firstRow + 1;
    return Number.isInteger(count) && count >= 1 && count <= CONTENT_LIMITS.rowCount ? count : null;
  }

  function rowsError(count: number | null): string | undefined {
    if (untilMode || count !== null) return undefined;
    return firstRow === null ? `Informe de 1 a ${CONTENT_LIMITS.rowCount} carreiras.` : `Informe um número a partir de ${firstRow}.`;
  }

  function build(common: StepCommon): Step | null {
    const count = untilMode ? null : rowCount();
    const built = buildInstructions(drafts);
    setDraftErrors(built.errors);
    const invalidDrafts = Object.keys(built.errors).length > 0;
    const invalid = fail({
      condition: untilMode && !condition.trim() ? CONDITION_REQUIRED : undefined,
      rows: rowsError(count),
      instructions: drafts.length > 0 ? undefined : 'Adicione ao menos uma instrução.',
      stitches:
        !stitches || integerIn(stitches, 0, CONTENT_LIMITS.expectedStitches) !== null
          ? undefined
          : 'Informe um número inteiro, zero ou maior.',
    });
    if (invalid || invalidDrafts) return null;

    return {
      ...row,
      ...common,
      kind: 'row',
      rowCount: count,
      until: untilMode ? condition.trim() : null,
      expectedStitches: stitches ? Number(stitches) : null,
      instructions: built.instructions,
    };
  }

  function changeDrafts(next: InstructionDraft[]) {
    setDrafts(next);
    setDraftErrors({});
    clear();
  }

  function selectStitch(draftKey: string, value: string) {
    setDrafts((current) => updateDraft(current, draftKey, { stitch: value }));
    setDraftErrors({});
  }

  return {
    untilMode,
    setUntilMode: (value: boolean) => {
      setUntilMode(value);
      clear();
    },
    condition,
    setCondition,
    rows,
    setRows,
    stitches,
    setStitches,
    drafts,
    draftErrors,
    changeDrafts,
    selectStitch,
    errors,
    build,
  };
}
