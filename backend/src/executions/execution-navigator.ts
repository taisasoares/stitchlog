import { RecipeContent } from '../recipe-content/content.types';
import { endInstructions, endRows, reopenInstructions, reopenRows } from './loop-actions';
import { ExecutionActionError, positionOf } from './execution-position';
import { ExecutionRun } from './execution-run';
import { ExecutionAction, ExecutionState } from './execution.types';
import {
  advance,
  back,
  completeGuidance,
  completeRow,
  uncompleteGuidance,
  uncompleteRow,
} from './row-actions';

export {
  completionOf,
  ExecutionActionError,
  initialState,
  positionOf,
  summarize,
} from './execution-position';

export function applyAction(
  content: RecipeContent,
  current: ExecutionState,
  action: ExecutionAction,
): ExecutionState {
  const run = new ExecutionRun(content, structuredClone(current));
  dispatch(run, action);
  return run.state;
}

function dispatch(run: ExecutionRun, action: ExecutionAction): void {
  switch (action.type) {
    case 'advance': return advance(run);
    case 'back': return back(run);
    case 'goto':
      run.state.cursor = positionOf(run.find(action.to));
      return undefined;
    case 'complete_row': return completeRow(run, run.target(action.at, 'row'));
    case 'uncomplete_row': return uncompleteRow(run, run.target(action.at, 'row'));
    case 'complete_guidance': return completeGuidance(run, run.target(action.at, 'guidance'));
    case 'uncomplete_guidance': return uncompleteGuidance(run, run.target(action.at, 'guidance'));
    case 'end_condition':
      return action.scope === 'rows' ? endRows(run) : endInstructions(run);
    case 'reopen_condition':
      return action.scope === 'rows'
        ? reopenRows(run, action.stepKey, action.unit)
        : reopenInstructions(run, action.instructionKey);
    case 'restart_unit': return restartUnit(run, action.sectionKey, action.unit);
  }
}

function restartUnit(run: ExecutionRun, sectionKey: string, unit: number): void {
  const section = run.content.sections.find(({ key }) => key === sectionKey);
  if (!section || !Number.isInteger(unit) || unit < 1 || unit > section.units) {
    throw new ExecutionActionError('Essa unidade não existe na receita.');
  }
  const outside = (item: { stepKey: string; unit: number }) => (
    item.unit !== unit || run.steps.get(item.stepKey)!.section.key !== sectionKey
  );
  run.state.rows = run.state.rows.filter(outside);
  run.state.guidances = run.state.guidances.filter(outside);
  run.state.loops = run.state.loops.filter(outside);
  const first = run.occurrences().find((item) => (
    item.sectionKey === sectionKey && item.unit === unit
  ));
  run.state.cursor = first ? positionOf(first) : null;
}
