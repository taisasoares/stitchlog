import { Occurrence, occurrenceKey } from '../recipe-content/occurrences';
import { completionOf, ExecutionActionError, positionOf } from './execution-position';
import { ExecutionRun } from './execution-run';
import { RowProgress } from './execution.types';
import { completeEarlier } from './row-actions';
import { endOf, locate, startOf } from './row-instructions';

function hasWork(run: ExecutionRun, occurrence: Occurrence, row: RowProgress | undefined): boolean {
  if (occurrence.type === 'guidance') return completionOf(run.state)(occurrence);
  if (!row) return false;
  if (row.status === 'completed') return true;
  if (Object.keys(row.groups).length > 0) return true;
  if (!row.position) return false;
  const start = startOf(run.rowStep(occurrence.stepKey).instructions[0]);
  return row.position.instructionKey !== start.instructionKey
    || row.position.innerKey !== start.innerKey
    || row.position.repetition !== start.repetition;
}

export function endRows(run: ExecutionRun): void {
  const occurrence = run.cursorOccurrence();
  const loop = run.loopOf(occurrence);
  if (!loop || run.loopState(loop.key, loop.unit).ended) {
    throw new ExecutionActionError('Não há repetição de carreiras aberta nesta posição.');
  }
  const state = run.loopState(loop.key, loop.unit);
  const members = run.occurrencesOfLoop(loop);
  const rows = new Map(run.state.rows.map((row) => [occurrenceKey(row), row]));
  state.rounds = members.reduce((rounds, item) => {
    const row = item.type === 'row' ? rows.get(occurrenceKey(item)) : undefined;
    return hasWork(run, item, row) ? Math.max(rounds, run.loopOf(item)!.round) : rounds;
  }, Math.max(loop.round - 1, 1));
  state.ended = true;

  const dropped = new Set(members
    .filter((item) => item.type === 'row' && run.loopOf(item)!.round > state.rounds)
    .map(occurrenceKey));
  run.state.rows = run.state.rows.filter((row) => !dropped.has(occurrenceKey(row)));

  if (loop.round > state.rounds) {
    const remaining = run.occurrencesOfLoop(loop);
    run.state.cursor = run.positionAfter(remaining[remaining.length - 1]);
  }
}

export function reopenRows(run: ExecutionRun, stepKey: string, unit: number): void {
  const state = run.state.loops.find((item) => item.stepKey === stepKey && item.unit === unit);
  if (!state?.ended) throw new ExecutionActionError('Essa repetição não está encerrada.');
  state.ended = false;
  const members = run.occurrencesOfLoop({ key: stepKey, unit });
  run.state.cursor = positionOf(members[members.length - 1]);
}

export function endInstructions(run: ExecutionRun): void {
  const occurrence = run.target(undefined, 'row');
  const { instructions } = run.rowStep(occurrence.stepKey);
  const row = run.rowProgress(occurrence);
  const position = row.position ?? startOf(instructions[0]);
  const { index, instruction, inner } = locate(instructions, position);
  if (instruction.kind !== 'group' || instruction.repeat.mode !== 'until'
    || row.groups[instruction.key]?.conditionMet) {
    throw new ExecutionActionError('Não há repetição de instruções aberta nesta posição.');
  }
  row.groups[instruction.key] = {
    repetitions: inner === 0 ? position.repetition! - 1 : position.repetition!,
    conditionMet: true,
  };
  if (index + 1 < instructions.length) {
    row.position = startOf(instructions[index + 1]);
    return;
  }
  row.position = endOf(instruction, row);
  if (row.status !== 'completed') completeEarlier(run, occurrence);
  row.status = 'completed';
  run.moveForward(occurrence);
}

export function reopenInstructions(run: ExecutionRun, instructionKey: string): void {
  const occurrence = run.target(undefined, 'row');
  const { instructions } = run.rowStep(occurrence.stepKey);
  const row = run.findRow(occurrence);
  const instruction = instructions.find(({ key }) => key === instructionKey);
  if (!row || !instruction || !row.groups[instructionKey]?.conditionMet) {
    throw new ExecutionActionError('Essa repetição não está encerrada.');
  }
  row.groups[instructionKey].conditionMet = false;
  row.status = 'in_progress';
  row.position = endOf(instruction, row);
}
