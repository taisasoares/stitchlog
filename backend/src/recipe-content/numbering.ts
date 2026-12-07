import type { RowBlockStep, Section, Step } from './content.types';

export interface RowRange {
  first: number | null;
  last: number | null;
}

export interface SectionNumbering {
  ranges: Map<string, RowRange>;
  totalRows: number | null;
}

export type ClosedLoops = ReadonlyMap<string, number>;

export function rowsPerPass(block: RowBlockStep): number {
  return block.steps.reduce(
    (total, step) => total + (step.kind === 'row' ? step.rowCount ?? 1 : 0),
    0,
  );
}

function rowsCovered(step: Step, closed: ClosedLoops): number | null {
  if (step.kind === 'guidance') return 0;
  if (step.kind === 'row') return step.rowCount ?? closed.get(step.key) ?? null;
  const passes = step.repeat.mode === 'fixed' ? step.repeat.count : closed.get(step.key);
  return passes === undefined ? null : passes * rowsPerPass(step);
}

export function numberSection(
  section: Section,
  closed: ClosedLoops = new Map(),
): SectionNumbering {
  const ranges = new Map<string, RowRange>();
  let next: number | null = 1;
  const advance = (from: number | null, rows: number | null): number | null => (
    from === null || rows === null ? null : from + rows
  );
  const range = (first: number | null, rows: number | null): RowRange => {
    const end = advance(first, rows);
    return { first, last: end === null ? null : end - 1 };
  };

  for (const step of section.steps) {
    if (step.kind === 'guidance') continue;
    const rows = rowsCovered(step, closed);
    ranges.set(step.key, range(next, rows));

    if (step.kind === 'row_block') {
      let inner = next;
      for (const child of step.steps) {
        if (child.kind !== 'row') continue;
        ranges.set(child.key, range(inner, child.rowCount ?? 1));
        inner = advance(inner, child.rowCount ?? 1);
      }
    }
    next = advance(next, rows);
  }

  return { ranges, totalRows: next === null ? null : next - 1 };
}
