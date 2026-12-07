import type { PoolClient } from 'pg';
import {
  GlossaryEntry,
  GuidanceStep,
  Instruction,
  RecipeContent,
  Repeat,
  RowStep,
  Section,
  SimpleInstruction,
  Step,
} from './content.types';

interface SectionRow {
  id: number;
  node_key: string;
  name: string;
  units: number;
  note: string | null;
}

interface GlossaryRow {
  id: number;
  node_key: string;
  term: string;
  abbreviation: string | null;
  definition: string | null;
}

interface RepeatColumns {
  repeat_mode: 'fixed' | 'until' | null;
  repeat_count: number | null;
  condition_text: string | null;
}

interface StepRow extends RepeatColumns {
  id: number;
  section_id: number;
  parent_step_id: number | null;
  node_key: string;
  kind: Step['kind'];
  row_count: number | null;
  expected_stitches: number | null;
  text: string | null;
  requires_completion: boolean | null;
  note: string | null;
}

interface InstructionRow extends RepeatColumns {
  id: number;
  step_id: number;
  parent_instruction_id: number | null;
  node_key: string;
  kind: Instruction['kind'];
  stitch_type_id: number | null;
  glossary_entry_id: number | null;
  quantity: number | null;
  text: string | null;
  same_point: boolean | null;
  note: string | null;
}

export async function readContent(client: PoolClient, versionId: number): Promise<RecipeContent> {
  const select = async <T extends object>(table: string): Promise<T[]> => (
    (await client.query<T>(
      `SELECT * FROM ${table} WHERE version_id = $1 ORDER BY position`,
      [versionId],
    )).rows
  );
  const glossaryRows = await select<GlossaryRow>('glossary_entries');
  const sectionRows = await select<SectionRow>('recipe_sections');
  const stepRows = await select<StepRow>('section_steps');
  const instructionRows = await select<InstructionRow>('row_instructions');

  const glossaryKeys = new Map(glossaryRows.map((row) => [row.id, row.node_key]));
  const stepsOf = groupBy(stepRows, (row) => (
    row.parent_step_id === null ? `section:${row.section_id}` : `step:${row.parent_step_id}`
  ));
  const instructionsOf = groupBy(instructionRows, (row) => (
    row.parent_instruction_id === null
      ? `step:${row.step_id}`
      : `group:${row.parent_instruction_id}`
  ));

  const simpleInstruction = (row: InstructionRow): SimpleInstruction => (
    row.kind === 'action'
      ? { kind: 'action', key: row.node_key, text: row.text!, quantity: row.quantity, note: row.note }
      : {
        kind: 'stitch',
        key: row.node_key,
        stitchTypeId: row.stitch_type_id,
        glossaryKey: row.glossary_entry_id === null
          ? null
          : glossaryKeys.get(row.glossary_entry_id)!,
        quantity: row.quantity!,
        note: row.note,
      }
  );
  const instruction = (row: InstructionRow): Instruction => (
    row.kind === 'group'
      ? {
        kind: 'group',
        key: row.node_key,
        repeat: toRepeat(row),
        samePoint: row.same_point!,
        instructions: (instructionsOf.get(`group:${row.id}`) ?? []).map(simpleInstruction),
        note: row.note,
      }
      : simpleInstruction(row)
  );
  const rowOrGuidance = (row: StepRow): RowStep | GuidanceStep => (
    row.kind === 'guidance'
      ? {
        kind: 'guidance',
        key: row.node_key,
        text: row.text!,
        requiresCompletion: row.requires_completion!,
        note: row.note,
      }
      : {
        kind: 'row',
        key: row.node_key,
        rowCount: row.row_count,
        until: row.condition_text,
        expectedStitches: row.expected_stitches,
        instructions: (instructionsOf.get(`step:${row.id}`) ?? []).map(instruction),
        note: row.note,
      }
  );
  const step = (row: StepRow): Step => (
    row.kind === 'row_block'
      ? {
        kind: 'row_block',
        key: row.node_key,
        repeat: toRepeat(row),
        steps: (stepsOf.get(`step:${row.id}`) ?? []).map(rowOrGuidance),
        note: row.note,
      }
      : rowOrGuidance(row)
  );

  return {
    glossary: glossaryRows.map((row): GlossaryEntry => ({
      key: row.node_key,
      term: row.term,
      abbreviation: row.abbreviation,
      definition: row.definition,
    })),
    sections: sectionRows.map((row): Section => ({
      key: row.node_key,
      name: row.name,
      units: row.units,
      note: row.note,
      steps: (stepsOf.get(`section:${row.id}`) ?? []).map(step),
    })),
  };
}

function toRepeat(row: RepeatColumns): Repeat {
  return row.repeat_mode === 'fixed'
    ? { mode: 'fixed', count: row.repeat_count! }
    : { mode: 'until', condition: row.condition_text! };
}

function groupBy<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}
