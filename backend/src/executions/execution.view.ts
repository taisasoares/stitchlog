import { RecipeContent } from '../recipe-content/content.types';
import { expandOccurrences } from '../recipe-content/occurrences';
import { completionOf, positionOf, summarize } from './execution-navigator';
import { StructuredExecutionRow } from './execution-state.repository';
import { ExecutionState, TrackedExecution } from './execution.types';

export function toTrackedExecution(
  execution: StructuredExecutionRow,
  content: RecipeContent,
  state: ExecutionState,
): TrackedExecution {
  const isDone = completionOf(state);
  const occurrences = expandOccurrences(content, state.loops).map((occurrence) => ({
    ...occurrence,
    completed: isDone(occurrence),
  }));
  const { cursor } = state;
  const matches = (item: { stepKey: string; unit: number; pass: number; row: number | null }) => (
    item.stepKey === cursor!.stepKey && item.unit === cursor!.unit
    && item.pass === cursor!.pass && item.row === cursor!.row
  );
  return {
    executionId: execution.id,
    recipeId: execution.recipe_id,
    versionId: execution.version_id,
    outdated: execution.version_id !== execution.current_version_id,
    revision: execution.revision,
    ...summarize(content, state),
    content,
    occurrences,
    cursor: (cursor && occurrences.find((item) => matches(positionOf(item)))) ?? null,
    row: (cursor && state.rows.find(matches)) ?? null,
    loops: [...state.loops].sort((first, second) => (
      first.stepKey.localeCompare(second.stepKey) || first.unit - second.unit
    )),
  };
}
