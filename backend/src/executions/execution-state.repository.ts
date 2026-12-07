import type { PoolClient } from 'pg';
import { LoopState } from '../recipe-content/occurrences';
import { occurrenceKey } from '../recipe-content/occurrences';
import { ExecutionState, Position, RowProgress } from './execution.types';

interface CursorColumns {
  cursor_step_id: number | null;
  cursor_unit: number | null;
  cursor_pass: number | null;
  cursor_row: number | null;
}

export interface StructuredExecutionRow extends CursorColumns {
  id: number;
  recipe_id: number;
  version_id: number;
  current_version_id: number | null;
  revision: number;
}

interface NodeIds {
  stepId: Map<string, number>;
  stepKey: Map<number, string>;
  instructionId: Map<string, number>;
  instructionKey: Map<number, string>;
}

export async function loadNodeIds(client: PoolClient, versionId: number): Promise<NodeIds> {
  const load = async (table: 'section_steps' | 'row_instructions') => (
    (await client.query<{ id: number; node_key: string }>(
      `SELECT id, node_key FROM ${table} WHERE version_id = $1`,
      [versionId],
    )).rows
  );
  const steps = await load('section_steps');
  const instructions = await load('row_instructions');
  return {
    stepId: new Map(steps.map((row) => [row.node_key, row.id])),
    stepKey: new Map(steps.map((row) => [row.id, row.node_key])),
    instructionId: new Map(instructions.map((row) => [row.node_key, row.id])),
    instructionKey: new Map(instructions.map((row) => [row.id, row.node_key])),
  };
}

export function cursorColumns(cursor: Position | null, ids: NodeIds) {
  return [
    cursor ? ids.stepId.get(cursor.stepKey)! : null,
    cursor?.unit ?? null,
    cursor?.pass ?? null,
    cursor?.row ?? null,
  ];
}

export async function loadState(
  client: PoolClient,
  execution: StructuredExecutionRow,
  ids: NodeIds,
): Promise<ExecutionState> {
  const select = async <T extends object>(table: string): Promise<T[]> => (
    (await client.query<T>(`SELECT * FROM ${table} WHERE execution_id = $1`, [execution.id])).rows
  );
  interface Place { step_id: number; unit: number; pass: number; row_index: number }
  const rowRows = await select<Place & {
    status: RowProgress['status'];
    current_instruction_id: number | null;
    current_inner_instruction_id: number | null;
    current_repetition: number | null;
  }>('execution_rows');
  const groupRows = await select<Place & {
    instruction_id: number; repetitions: number; condition_met: boolean;
  }>('execution_groups');
  const guidanceRows = await select<{ step_id: number; unit: number; pass: number }>('execution_guidances');
  const loopRows = await select<{ step_id: number; unit: number; rounds: number; ended: boolean }>('execution_loops');

  const placeOf = (item: Place) => `${item.step_id}|${item.unit}|${item.pass}|${item.row_index}`;
  const groupsOf = new Map<string, RowProgress['groups']>();
  for (const group of groupRows) {
    const groups = groupsOf.get(placeOf(group)) ?? {};
    groups[ids.instructionKey.get(group.instruction_id)!] = {
      repetitions: group.repetitions,
      conditionMet: group.condition_met,
    };
    groupsOf.set(placeOf(group), groups);
  }

  const rows = rowRows.map((row): RowProgress => ({
    stepKey: ids.stepKey.get(row.step_id)!,
    unit: row.unit,
    pass: row.pass,
    row: row.row_index,
    status: row.status,
    position: row.current_instruction_id === null ? null : {
      instructionKey: ids.instructionKey.get(row.current_instruction_id)!,
      innerKey: row.current_inner_instruction_id === null
        ? null
        : ids.instructionKey.get(row.current_inner_instruction_id)!,
      repetition: row.current_repetition,
    },
    groups: groupsOf.get(placeOf(row)) ?? {},
  }));

  return {
    cursor: execution.cursor_step_id === null ? null : {
      stepKey: ids.stepKey.get(execution.cursor_step_id)!,
      unit: execution.cursor_unit!,
      pass: execution.cursor_pass!,
      row: execution.cursor_row,
    },
    rows,
    guidances: guidanceRows.map((row) => ({
      stepKey: ids.stepKey.get(row.step_id)!, unit: row.unit, pass: row.pass,
    })),
    loops: loopRows.map((row): LoopState => ({
      stepKey: ids.stepKey.get(row.step_id)!, unit: row.unit, rounds: row.rounds, ended: row.ended,
    })),
  };
}

function diff<T>(before: T[], after: T[], keyOf: (item: T) => string) {
  const previous = new Map(before.map((item) => [keyOf(item), JSON.stringify(item)]));
  const current = new Set(after.map(keyOf));
  return {
    changed: after.filter((item) => previous.get(keyOf(item)) !== JSON.stringify(item)),
    removed: before.filter((item) => !current.has(keyOf(item))),
  };
}

export async function saveState(
  client: PoolClient,
  executionId: number,
  versionId: number,
  before: ExecutionState,
  after: ExecutionState,
  ids: NodeIds,
): Promise<void> {
  const step = (key: string) => ids.stepId.get(key)!;
  const instruction = (key: string | null) => (key === null ? null : ids.instructionId.get(key)!);

  const rows = diff(before.rows, after.rows, occurrenceKey);
  const completedBefore = new Map<string, Date | null>();
  for (const row of [...rows.removed, ...rows.changed]) {
    const deleted = await client.query<{ status: string; completed_at: Date | null }>(
      `DELETE FROM execution_rows
       WHERE execution_id = $1 AND step_id = $2 AND unit = $3 AND pass = $4 AND row_index = $5
       RETURNING status, completed_at`,
      [executionId, step(row.stepKey), row.unit, row.pass, row.row],
    );
    const previous = deleted.rows[0];
    if (previous?.status === 'completed') {
      completedBefore.set(occurrenceKey(row), previous.completed_at);
    }
  }
  for (const row of rows.changed) {
    const place = [executionId, versionId, step(row.stepKey), row.unit, row.pass, row.row];
    await client.query(
      `INSERT INTO execution_rows (
         execution_id, version_id, step_id, unit, pass, row_index, status,
         current_instruction_id, current_inner_instruction_id, current_repetition, completed_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7::varchar, $8, $9, $10,
         CASE WHEN $7::varchar = 'completed'
              THEN CASE WHEN $11::boolean THEN $12::timestamptz ELSE NOW() END
         END
       )`,
      [
        ...place, row.status,
        instruction(row.position?.instructionKey ?? null),
        instruction(row.position?.innerKey ?? null),
        row.position?.repetition ?? null,
        completedBefore.has(occurrenceKey(row)),
        completedBefore.get(occurrenceKey(row)) ?? null,
      ],
    );
    for (const [key, group] of Object.entries(row.groups)) {
      await client.query(
        `INSERT INTO execution_groups (
           execution_id, version_id, step_id, unit, pass, row_index,
           instruction_id, repetitions, condition_met
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [...place, instruction(key), group.repetitions, group.conditionMet],
      );
    }
  }

  const guidances = diff(before.guidances, after.guidances, occurrenceKey);
  for (const item of guidances.removed) {
    await client.query(
      `DELETE FROM execution_guidances
       WHERE execution_id = $1 AND step_id = $2 AND unit = $3 AND pass = $4`,
      [executionId, step(item.stepKey), item.unit, item.pass],
    );
  }
  for (const item of guidances.changed) {
    await client.query(
      `INSERT INTO execution_guidances (execution_id, version_id, step_id, unit, pass)
       VALUES ($1, $2, $3, $4, $5)`,
      [executionId, versionId, step(item.stepKey), item.unit, item.pass],
    );
  }

  const loops = diff(before.loops, after.loops, (loop) => `${loop.stepKey}|${loop.unit}`);
  for (const loop of loops.removed) {
    await client.query(
      'DELETE FROM execution_loops WHERE execution_id = $1 AND step_id = $2 AND unit = $3',
      [executionId, step(loop.stepKey), loop.unit],
    );
  }
  for (const loop of loops.changed) {
    await client.query(
      `INSERT INTO execution_loops (execution_id, version_id, step_id, unit, rounds, ended)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (execution_id, step_id, unit)
       DO UPDATE SET rounds = EXCLUDED.rounds, ended = EXCLUDED.ended`,
      [executionId, versionId, step(loop.stepKey), loop.unit, loop.rounds, loop.ended],
    );
  }
}
