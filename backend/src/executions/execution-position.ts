import { RecipeContent } from '../recipe-content/content.types';
import {
  expandOccurrences,
  hasOpenLoop,
  Occurrence,
  occurrenceKey,
} from '../recipe-content/occurrences';
import { ExecutionState, ExecutionSummary, Position } from './execution.types';

export class ExecutionActionError extends Error {}

export const samePosition = (a: Position, b: Position): boolean => (
  a.stepKey === b.stepKey && a.unit === b.unit && a.pass === b.pass && a.row === b.row
);

export const positionOf = (occurrence: Occurrence): Position => ({
  stepKey: occurrence.stepKey,
  unit: occurrence.unit,
  pass: occurrence.pass,
  row: occurrence.type === 'row' ? occurrence.row : null,
});

export function initialState(content: RecipeContent): ExecutionState {
  const [first] = expandOccurrences(content);
  return { cursor: first ? positionOf(first) : null, rows: [], guidances: [], loops: [] };
}

export function completionOf(state: ExecutionState): (occurrence: Occurrence) => boolean {
  const done = new Set([
    ...state.rows.filter((row) => row.status === 'completed')
      .map(occurrenceKey),
    ...state.guidances.map(occurrenceKey),
  ]);
  return (occurrence) => done.has(occurrenceKey(occurrence));
}

export const isRequired = (occurrence: Occurrence): boolean => (
  occurrence.type === 'row' || occurrence.requiresCompletion
);

export function summarize(content: RecipeContent, state: ExecutionState): ExecutionSummary {
  const required = expandOccurrences(content, state.loops).filter(isRequired);
  const completedItems = required.filter(completionOf(state)).length;
  const totalItems = required.length;
  const open = hasOpenLoop(content, state.loops);
  const completed = !open && completedItems === totalItems
    && (totalItems > 0 || state.cursor === null);
  let progress: number | null = null;
  if (!open) {
    progress = totalItems === 0
      ? (completed ? 100 : 0)
      : Math.floor((completedItems * 100) / totalItems);
  }
  return { completedItems, totalItems, progress, completed };
}

