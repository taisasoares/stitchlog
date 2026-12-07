import { Occurrence, occurrenceKey } from '../recipe-content/occurrences';
import {
  completionOf,
  ExecutionActionError,
  isRequired,
  positionOf,
  samePosition,
} from './execution-position';
import { ExecutionRun } from './execution-run';
import { endOf, locate, previousInRow, startOf } from './row-instructions';

function neighbours(run: ExecutionRun, occurrence: Occurrence, side: 'before' | 'after'): Occurrence[] {
  const unit = run.occurrences().filter((item) => (
    item.sectionKey === occurrence.sectionKey && item.unit === occurrence.unit
  ));
  const index = unit.findIndex((item) => occurrenceKey(item) === occurrenceKey(occurrence));
  const items = side === 'before' ? unit.slice(0, index) : unit.slice(index + 1);
  return items.filter(isRequired);
}

export function completeEarlier(run: ExecutionRun, occurrence: Occurrence): void {
  const isDone = completionOf(run.state);
  const rows = new Map(run.state.rows.map((row) => [occurrenceKey(row), row]));
  for (const item of neighbours(run, occurrence, 'before')) {
    if (isDone(item)) continue;
    const { stepKey, unit, pass } = item;
    if (item.type === 'guidance') {
      run.state.guidances.push({ stepKey, unit, pass });
      continue;
    }
    let row = rows.get(occurrenceKey(item));
    if (!row) {
      row = { stepKey, unit, pass, row: item.row, status: 'in_progress', position: null, groups: {} };
      run.state.rows.push(row);
    }
    const { instructions } = run.rowStep(stepKey);
    row.status = 'completed';
    row.position = endOf(instructions[instructions.length - 1], row);
  }
}

function uncompleteLater(run: ExecutionRun, occurrence: Occurrence): void {
  const isDone = completionOf(run.state);
  const undone = new Set(neighbours(run, occurrence, 'after').filter(isDone).map(occurrenceKey));
  run.state.rows = run.state.rows.filter((row) => !undone.has(occurrenceKey(row)));
  run.state.guidances = run.state.guidances.filter((done) => !undone.has(occurrenceKey(done)));
}

export function uncompleteRow(run: ExecutionRun, occurrence: Extract<Occurrence, { type: 'row' }>): void {
  const row = run.findRow(occurrence);
  if (row?.status !== 'completed') return;
  row.status = 'in_progress';
  uncompleteLater(run, occurrence);
}

export function uncompleteGuidance(
  run: ExecutionRun,
  occurrence: Extract<Occurrence, { type: 'guidance' }>,
): void {
  if (!completionOf(run.state)(occurrence)) return;
  const key = occurrenceKey(occurrence);
  run.state.guidances = run.state.guidances.filter((done) => occurrenceKey(done) !== key);
  uncompleteLater(run, occurrence);
}

export function advance(run: ExecutionRun): void {
  const occurrence = run.cursorOccurrence();
  if (occurrence.type === 'guidance') {
    if (occurrence.requiresCompletion) completeGuidance(run, occurrence);
    else run.moveForward(occurrence);
    return;
  }

  const { instructions } = run.rowStep(occurrence.stepKey);
  const row = run.rowProgress(occurrence);
  const position = row.position ?? startOf(instructions[0]);
  const { index, instruction, inner } = locate(instructions, position);

  if (instruction.kind === 'group') {
    if (inner + 1 < instruction.instructions.length) {
      row.position = { ...position, innerKey: instruction.instructions[inner + 1].key };
      return;
    }
    const done = position.repetition!;
    const group = row.groups[instruction.key] ?? { repetitions: 0, conditionMet: false };
    group.repetitions = Math.max(group.repetitions, done);
    row.groups[instruction.key] = group;
    const again = instruction.repeat.mode === 'fixed'
      ? done < instruction.repeat.count
      : !group.conditionMet || done < group.repetitions;
    if (again) {
      row.position = { ...startOf(instruction), repetition: done + 1 };
      return;
    }
  }

  if (index + 1 < instructions.length) {
    row.position = startOf(instructions[index + 1]);
    return;
  }
  row.position = position;
  if (row.status !== 'completed') completeEarlier(run, occurrence);
  row.status = 'completed';
  run.moveForward(occurrence);
}

export function back(run: ExecutionRun): void {
  if (run.state.cursor) {
    const occurrence = run.cursorOccurrence();
    if (occurrence.type === 'row') {
      const row = run.findRow(occurrence);
      const previous = row?.position && previousInRow(run.rowStep(occurrence.stepKey).instructions, row);
      if (row && previous) {
        row.position = previous;
        return;
      }
    }
  }

  const list = run.occurrences();
  const index = run.state.cursor
    ? list.findIndex((item) => samePosition(positionOf(item), run.state.cursor!))
    : list.length;
  const target = list[index - 1];
  if (!target) throw new ExecutionActionError('A execução já está no início.');
  run.state.cursor = positionOf(target);

  const row = target.type === 'row' ? run.findRow(target) : undefined;
  if (row) {
    const { instructions } = run.rowStep(target.stepKey);
    row.position = endOf(instructions[instructions.length - 1], row);
  }
}

export function completeRow(run: ExecutionRun, occurrence: Extract<Occurrence, { type: 'row' }>): void {
  const { instructions } = run.rowStep(occurrence.stepKey);
  const row = run.rowProgress(occurrence);
  if (row.status !== 'completed') completeEarlier(run, occurrence);
  row.status = 'completed';
  row.position = endOf(instructions[instructions.length - 1], row);
  if (run.isCursor(occurrence)) run.moveForward(occurrence);
}

export function completeGuidance(run: ExecutionRun, occurrence: Extract<Occurrence, { type: 'guidance' }>): void {
  if (!occurrence.requiresCompletion) {
    throw new ExecutionActionError('Essa orientação é apenas informativa.');
  }
  if (!completionOf(run.state)(occurrence)) {
    completeEarlier(run, occurrence);
    const { stepKey, unit, pass } = occurrence;
    run.state.guidances.push({ stepKey, unit, pass });
  }
  if (run.isCursor(occurrence)) run.moveForward(occurrence);
}
