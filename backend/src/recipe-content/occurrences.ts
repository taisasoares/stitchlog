import type {
  GuidanceStep,
  RecipeContent,
  RowStep,
  Section,
  Step,
} from './content.types';
import { numberSection, rowsPerPass, type ClosedLoops } from './numbering';

export interface LoopState {
  stepKey: string;
  unit: number;
  rounds: number;
  ended: boolean;
}

interface BaseOccurrence {
  sectionKey: string;
  unit: number;
  stepKey: string;
  blockKey: string | null;
  pass: number;
}

interface RowOccurrence extends BaseOccurrence {
  type: 'row';
  row: number;
  rowNumber: number | null;
}

interface GuidanceOccurrence extends BaseOccurrence {
  type: 'guidance';
  requiresCompletion: boolean;
}

export type Occurrence = RowOccurrence | GuidanceOccurrence;

export function occurrenceKey(
  item: { stepKey: string; unit: number; pass: number; row?: number | null },
): string {
  return `${item.stepKey}|${item.unit}|${item.pass}|${item.row ?? ''}`;
}

const isUntil = (step: Step): boolean => (
  (step.kind === 'row' && step.until !== null)
  || (step.kind === 'row_block' && step.repeat.mode === 'until')
);

const findLoop = (loops: readonly LoopState[], stepKey: string, unit: number) => (
  loops.find((loop) => loop.stepKey === stepKey && loop.unit === unit)
);

export function expandOccurrences(
  content: RecipeContent,
  loops: readonly LoopState[] = [],
): Occurrence[] {
  return content.sections.flatMap((section) => (
    Array.from({ length: section.units }, (_, index) => (
      expandUnit(section, index + 1, loops)
    )).flat()
  ));
}

function expandUnit(section: Section, unit: number, loops: readonly LoopState[]): Occurrence[] {
  const closed: ClosedLoops = new Map(
    loops.filter((loop) => loop.unit === unit && loop.ended)
      .map((loop) => [loop.stepKey, loop.rounds]),
  );
  const { ranges } = numberSection(section, closed);
  const base = { sectionKey: section.key, unit };
  const result: Occurrence[] = [];

  const guidance = (step: GuidanceStep, blockKey: string | null, pass: number) => {
    result.push({
      ...base, type: 'guidance', stepKey: step.key, blockKey, pass,
      requiresCompletion: step.requiresCompletion,
    });
  };
  const rows = (
    step: RowStep, count: number, blockKey: string | null, pass: number, offset: number,
  ) => {
    const first = ranges.get(step.key)?.first ?? null;
    for (let row = 1; row <= count; row += 1) {
      result.push({
        ...base, type: 'row', stepKey: step.key, blockKey, pass, row,
        rowNumber: first === null ? null : first + offset + row - 1,
      });
    }
  };
  const roundsOf = (stepKey: string) => Math.max(findLoop(loops, stepKey, unit)?.rounds ?? 1, 1);

  for (const step of section.steps) {
    if (step.kind === 'guidance') {
      guidance(step, null, 1);
    } else if (step.kind === 'row') {
      rows(step, step.rowCount ?? roundsOf(step.key), null, 1, 0);
    } else {
      const passes = step.repeat.mode === 'fixed' ? step.repeat.count : roundsOf(step.key);
      for (let pass = 1; pass <= passes; pass += 1) {
        for (const child of step.steps) {
          if (child.kind === 'guidance') guidance(child, step.key, pass);
          else rows(child, child.rowCount ?? 1, step.key, pass, (pass - 1) * rowsPerPass(step));
        }
      }
    }
  }
  return result;
}

export function hasOpenLoop(content: RecipeContent, loops: readonly LoopState[] = []): boolean {
  return content.sections.some((section) => section.steps.filter(isUntil).some((step) => (
    Array.from({ length: section.units }, (_, index) => index + 1)
      .some((unit) => !findLoop(loops, step.key, unit)?.ended)
  )));
}
