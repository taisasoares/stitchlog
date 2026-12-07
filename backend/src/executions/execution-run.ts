import { RecipeContent, RowStep } from '../recipe-content/content.types';
import {
  expandOccurrences,
  LoopState,
  Occurrence,
} from '../recipe-content/occurrences';
import { indexSteps, StepPlace } from '../recipe-content/tree';
import {
  completionOf,
  ExecutionActionError,
  isRequired,
  positionOf,
  samePosition,
} from './execution-position';
import { ExecutionState, Position, RowProgress } from './execution.types';

export interface LoopRef {
  key: string;
  unit: number;
  round: number;
}

export class ExecutionRun {
  readonly steps: Map<string, StepPlace>;

  constructor(readonly content: RecipeContent, readonly state: ExecutionState) {
    this.steps = indexSteps(content.sections);
  }

  occurrences(): Occurrence[] {
    return expandOccurrences(this.content, this.state.loops);
  }

  find(position: Position): Occurrence {
    const found = this.occurrences().find((item) => samePosition(positionOf(item), position));
    if (!found) throw new ExecutionActionError('Essa posição não existe na receita.');
    return found;
  }

  cursorOccurrence(): Occurrence {
    if (!this.state.cursor) throw new ExecutionActionError('A execução já chegou ao fim.');
    return this.find(this.state.cursor);
  }

  target<T extends Occurrence['type']>(
    at: Position | undefined,
    type: T,
  ): Extract<Occurrence, { type: T }> {
    const occurrence = at ? this.find(at) : this.cursorOccurrence();
    if (occurrence.type !== type) {
      throw new ExecutionActionError(
        type === 'row' ? 'A posição não é uma carreira.' : 'A posição não é uma orientação.',
      );
    }
    return occurrence as Extract<Occurrence, { type: T }>;
  }

  isCursor(occurrence: Occurrence): boolean {
    return Boolean(this.state.cursor
      && samePosition(this.state.cursor, positionOf(occurrence)));
  }

  loopOf(occurrence: Occurrence): LoopRef | null {
    const { block, step } = this.steps.get(occurrence.stepKey)!;
    if (block) {
      return block.repeat.mode === 'until'
        ? { key: block.key, unit: occurrence.unit, round: occurrence.pass }
        : null;
    }
    if (occurrence.type === 'row' && step.kind === 'row' && step.until !== null) {
      return { key: step.key, unit: occurrence.unit, round: occurrence.row };
    }
    return null;
  }

  loopState(key: string, unit: number): LoopState {
    let loop = this.state.loops.find((item) => item.stepKey === key && item.unit === unit);
    if (!loop) {
      loop = { stepKey: key, unit, rounds: 1, ended: false };
      this.state.loops.push(loop);
    }
    return loop;
  }

  occurrencesOfLoop(loop: Pick<LoopRef, 'key' | 'unit'>): Occurrence[] {
    return this.occurrences().filter((item) => {
      const ref = this.loopOf(item);
      return ref?.key === loop.key && ref.unit === loop.unit;
    });
  }

  firstPending(): Position | null {
    const isDone = completionOf(this.state);
    const pending = this.occurrences().find((item) => isRequired(item) && !isDone(item));
    return pending ? positionOf(pending) : null;
  }

  positionAfter(occurrence: Occurrence): Position | null {
    const list = this.occurrences();
    const index = list.findIndex((item) => samePosition(positionOf(item), positionOf(occurrence)));
    const next = list[index + 1];
    return next ? positionOf(next) : this.firstPending();
  }

  moveForward(occurrence: Occurrence): void {
    const loop = this.loopOf(occurrence);
    if (loop) {
      const state = this.loopState(loop.key, loop.unit);
      const inRound = this.occurrencesOfLoop(loop)
        .filter((item) => this.loopOf(item)!.round === loop.round);
      const lastOfRound = samePosition(positionOf(inRound[inRound.length - 1]), positionOf(occurrence));
      if (!state.ended && lastOfRound && loop.round === state.rounds) state.rounds += 1;
    }
    this.state.cursor = this.positionAfter(occurrence);
  }

  rowStep(stepKey: string): RowStep {
    return this.steps.get(stepKey)!.step as RowStep;
  }

  findRow(position: Pick<Position, 'stepKey' | 'unit' | 'pass' | 'row'>): RowProgress | undefined {
    return this.state.rows.find((row) => (
      row.stepKey === position.stepKey && row.unit === position.unit
      && row.pass === position.pass && row.row === position.row
    ));
  }

  rowProgress(occurrence: Extract<Occurrence, { type: 'row' }>): RowProgress {
    let row = this.findRow(occurrence);
    if (!row) {
      const { stepKey, unit, pass } = occurrence;
      row = {
        stepKey, unit, pass, row: occurrence.row,
        status: 'in_progress', position: null, groups: {},
      };
      this.state.rows.push(row);
    }
    return row;
  }
}
