import type { PoolClient } from 'pg';
import { Instruction, RecipeContent, Repeat, Step } from './content.types';

export async function insertContent(
  client: PoolClient,
  versionId: number,
  { glossary, sections }: RecipeContent,
): Promise<void> {
  const insert = async (table: string, columns: Record<string, unknown>): Promise<number> => {
    const names = ['version_id', ...Object.keys(columns)];
    const result = await client.query<{ id: number }>(
      `INSERT INTO ${table} (${names.join(', ')})
       VALUES (${names.map((_, index) => `$${index + 1}`).join(', ')})
       RETURNING id`,
      [versionId, ...Object.values(columns)],
    );
    return result.rows[0].id;
  };

  const glossaryIds = new Map<string, number>();
  for (const [index, entry] of glossary.entries()) {
    glossaryIds.set(entry.key, await insert('glossary_entries', {
      node_key: entry.key,
      position: index + 1,
      term: entry.term,
      abbreviation: entry.abbreviation,
      definition: entry.definition,
    }));
  }

  const insertInstructions = async (
    stepId: number,
    instructions: Instruction[],
    parentId: number | null,
  ): Promise<void> => {
    for (const [index, item] of instructions.entries()) {
      const base = {
        step_id: stepId,
        parent_instruction_id: parentId,
        node_key: item.key,
        position: index + 1,
        kind: item.kind,
        note: item.note,
      };
      if (item.kind === 'group') {
        const groupId = await insert('row_instructions', {
          ...base, same_point: item.samePoint, ...repeatColumns(item.repeat),
        });
        await insertInstructions(stepId, item.instructions, groupId);
      } else if (item.kind === 'action') {
        await insert('row_instructions', { ...base, text: item.text, quantity: item.quantity });
      } else {
        let glossaryId: number | null = null;
        if (item.glossaryKey !== null) {
          const found = glossaryIds.get(item.glossaryKey);
          if (found === undefined) throw new Error(`Glossário sem a chave ${item.glossaryKey}.`);
          glossaryId = found;
        }
        await insert('row_instructions', {
          ...base,
          stitch_type_id: item.stitchTypeId,
          glossary_entry_id: glossaryId,
          quantity: item.quantity,
        });
      }
    }
  };

  const insertSteps = async (
    sectionId: number,
    steps: Step[],
    parentId: number | null,
  ): Promise<void> => {
    for (const [index, item] of steps.entries()) {
      const base = {
        section_id: sectionId,
        parent_step_id: parentId,
        node_key: item.key,
        position: index + 1,
        kind: item.kind,
        note: item.note,
      };
      if (item.kind === 'guidance') {
        await insert('section_steps', {
          ...base, text: item.text, requires_completion: item.requiresCompletion,
        });
      } else if (item.kind === 'row') {
        const stepId = await insert('section_steps', {
          ...base,
          row_count: item.rowCount,
          condition_text: item.until,
          expected_stitches: item.expectedStitches,
        });
        await insertInstructions(stepId, item.instructions, null);
      } else {
        const blockId = await insert('section_steps', { ...base, ...repeatColumns(item.repeat) });
        await insertSteps(sectionId, item.steps, blockId);
      }
    }
  };

  for (const [index, section] of sections.entries()) {
    const sectionId = await insert('recipe_sections', {
      node_key: section.key,
      position: index + 1,
      name: section.name,
      units: section.units,
      note: section.note,
    });
    await insertSteps(sectionId, section.steps, null);
  }
}

function repeatColumns(repeat: Repeat) {
  return {
    repeat_mode: repeat.mode,
    repeat_count: repeat.mode === 'fixed' ? repeat.count : null,
    condition_text: repeat.mode === 'until' ? repeat.condition : null,
  };
}
