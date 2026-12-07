import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';
import * as fixtures from './content.fixtures';
import { STITCH_CATALOG } from './content.types';
import { parseContent } from '../testing/parse-content';

const PASSWORD_HASH = '$2b$12$fAU8yq8CdsHNizj63CeJUO.acoR3o6XZ5TMA9eIrBYw25LqxSydom';
const CONTENT_TABLES = [
  'recipe_versions', 'recipe_sections', 'section_steps', 'row_instructions', 'glossary_entries',
];
const PROGRESS_TABLES = [
  'execution_rows', 'execution_groups', 'execution_guidances', 'execution_loops',
];

test('persistência do conteúdo estruturado', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('content');
  const { pool } = await import('../db');
  const { ContentRepository } = await import('./content.repository');
  const { withTransaction } = await import('../transaction');
  t.after(async () => {
    await pool.end();
    await drop();
  });
  const repository = new ContentRepository();

  const one = async (query: string, values: unknown[] = []) => (
    (await pool.query(query, values)).rows[0]
  );
  const count = async (table: string): Promise<number> => (
    (await one(`SELECT COUNT(*)::int AS total FROM ${table}`)).total
  );
  const counts = (tables: string[]) => Promise.all(tables.map(count));

  async function createRecipe(): Promise<{ userId: number; recipeId: number }> {
    const { id: userId } = await one(
      `INSERT INTO users (name, email, password_hash)
       VALUES ('Teste', 'u' || nextval('users_id_seq') || '@example.com', $1) RETURNING id`,
      [PASSWORD_HASH],
    );
    const { id: recipeId } = await one(
      `INSERT INTO recipes (title, difficulty, user_id)
       VALUES ('Receita', 'Iniciante', $1) RETURNING id`,
      [userId],
    );
    return { userId, recipeId };
  }

  async function createExecution(userId: number, recipeId: number, versionId: number) {
    const { id: stepId } = await one(
      `SELECT s.id FROM section_steps s JOIN row_instructions i ON i.step_id = s.id
       WHERE s.version_id = $1 AND i.kind = 'group' ORDER BY s.id LIMIT 1`,
      [versionId],
    );
    const { id: groupId } = await one(
      `SELECT id FROM row_instructions WHERE step_id = $1 AND kind = 'group' LIMIT 1`,
      [stepId],
    );
    const { id } = await one(
      `INSERT INTO executions
         (user_id, recipe_id, version_id, cursor_step_id, cursor_unit, cursor_pass, cursor_row,
          progress)
       VALUES ($1, $2, $3, $4, 1, 1, 1, NULL) RETURNING id`,
      [userId, recipeId, versionId, stepId],
    );
    const key = [id, versionId, stepId];
    await pool.query(
      `INSERT INTO execution_rows
         (execution_id, version_id, step_id, unit, pass, row_index, current_instruction_id)
       VALUES ($1, $2, $3, 1, 1, 1, $4)`,
      [...key, groupId],
    );
    await pool.query(
      `INSERT INTO execution_groups
         (execution_id, version_id, step_id, unit, pass, row_index, instruction_id)
       VALUES ($1, $2, $3, 1, 1, 1, $4)`,
      [...key, groupId],
    );
    await pool.query(
      `INSERT INTO execution_guidances (execution_id, version_id, step_id, unit, pass)
       VALUES ($1, $2, $3, 1, 1)`,
      key,
    );
    await pool.query(
      `INSERT INTO execution_loops (execution_id, version_id, step_id, unit)
       VALUES ($1, $2, $3, 1)`,
      key,
    );
    return { id, stepId };
  }

  await t.test('o catálogo de pontos do banco é o mesmo do código', async () => {
    const { rows } = await pool.query(
      'SELECT id, abbreviation, name FROM stitch_types ORDER BY id',
    );
    assert.deepEqual(rows, STITCH_CATALOG.map((item) => ({ ...item })));
  });

  await t.test('toda receita de referência volta do banco sem perdas', async () => {
    for (const [name, input] of Object.entries(fixtures)) {
      const { recipeId } = await createRecipe();
      const content = parseContent(input);
      const versionId = await repository.replace(recipeId, content);
      assert.deepEqual(await repository.findCurrent(recipeId), { versionId, content }, name);
    }
  });

  await t.test('só há versão nova quando o conteúdo muda, e a sem uso é apagada', async () => {
    const { recipeId } = await createRecipe();
    const empty = parseContent({ sections: [] });
    assert.equal(await repository.replace(recipeId, empty), null);
    assert.equal(await repository.findCurrent(recipeId), null);

    const content = parseContent(fixtures.chick);
    const first = await repository.replace(recipeId, content);
    assert.equal(await repository.replace(recipeId, structuredClone(content)), first);

    const changed = structuredClone(content);
    changed.sections[1].units = 4;
    const second = await repository.replace(recipeId, changed);
    assert.notEqual(second, first);
    const { rows } = await pool.query(
      'SELECT id, version_number FROM recipe_versions WHERE recipe_id = $1',
      [recipeId],
    );
    assert.deepEqual(rows, [{ id: second, version_number: 2 }]);

    await repository.replace(recipeId, empty);
    assert.deepEqual((await repository.findCurrent(recipeId))?.content, empty);
  });

  await t.test('a versão usada por uma execução é preservada', async () => {
    const { userId, recipeId } = await createRecipe();
    const original = parseContent(fixtures.combined);
    const first = (await repository.replace(recipeId, original))!;
    await createExecution(userId, recipeId, first);

    const changed = structuredClone(original);
    changed.sections[0].name = 'Peça revisada';
    await repository.replace(recipeId, changed);

    const kept = await withTransaction((client) => repository.findByVersion(client, first));
    assert.deepEqual(kept, original);
    await assert.rejects(
      pool.query('DELETE FROM recipe_versions WHERE id = $1', [first]),
      { code: '23503' },
    );
  });

  await t.test('uma falha no meio da gravação não deixa resíduo', async () => {
    const { recipeId } = await createRecipe();
    const content = parseContent(fixtures.chick);
    const versionId = await repository.replace(recipeId, content);
    const before = await counts(CONTENT_TABLES);

    const broken = structuredClone(content);
    broken.sections.at(-1)!.steps.push({
      kind: 'row', key: 'quebrada', rowCount: 1, until: null, expectedStitches: null, note: null,
      instructions: [{
        kind: 'stitch', key: 'inexistente', stitchTypeId: 99, glossaryKey: null,
        quantity: 1, note: null,
      }],
    });
    await assert.rejects(repository.replace(recipeId, broken), { code: '23503' });

    assert.deepEqual(await counts(CONTENT_TABLES), before);
    assert.deepEqual(await repository.findCurrent(recipeId), { versionId, content });
  });

  await t.test('gravações simultâneas da mesma receita são serializadas', async () => {
    const { recipeId } = await createRecipe();
    const results = await Promise.all([
      repository.replace(recipeId, parseContent(fixtures.bag)),
      repository.replace(recipeId, parseContent(fixtures.garment)),
    ]);
    const { rows } = await pool.query(
      'SELECT id, version_number FROM recipe_versions WHERE recipe_id = $1',
      [recipeId],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].version_number, 2);
    assert.ok(results.includes(rows[0].id));
  });

  await t.test('o banco recusa estruturas inválidas e ligações entre versões', async () => {
    const mine = await createRecipe();
    const other = await createRecipe();
    const versionId = (await repository.replace(mine.recipeId, parseContent(fixtures.combined)))!;
    const otherId = (await repository.replace(other.recipeId, parseContent(fixtures.combined)))!;
    const section = await one('SELECT id FROM recipe_sections WHERE version_id = $1', [versionId]);
    const foreignStep = await one(
      'SELECT id FROM section_steps WHERE version_id = $1 ORDER BY id LIMIT 1', [otherId],
    );
    const execution = await createExecution(mine.userId, mine.recipeId, versionId);

    const step = (columns: string, values: string) => (
      `INSERT INTO section_steps (version_id, section_id, node_key, position, ${columns})
       VALUES (${versionId}, ${section.id}, 'x', 99, ${values})`
    );
    const instruction = (columns: string, values: string) => (
      `INSERT INTO row_instructions (version_id, step_id, node_key, position, ${columns})
       VALUES (${versionId}, ${execution.stepId}, 'x', 99, ${values})`
    );
    const cases: Array<[string, string]> = [
      ['23514', step('kind', `'row'`)],
      ['23514', step('kind, row_count, condition_text', `'row', 2, 'x'`)],
      ['23514', step('kind, row_count', `'row', 0`)],
      ['23514', step('kind, row_count, expected_stitches', `'row', 1, -1`)],
      ['23514', step('kind, text', `'guidance', 'x'`)],
      ['23514', step('kind, repeat_mode', `'row_block', 'fixed'`)],
      ['23514', step('kind, repeat_mode, repeat_count, condition_text',
        `'row_block', 'until', 2, 'x'`)],
      ['23514', instruction('kind, quantity', `'stitch', 1`)],
      ['23514', instruction('kind, stitch_type_id', `'stitch', 3`)],
      ['23514', instruction('kind', `'action'`)],
      ['23514', instruction('kind, repeat_mode, repeat_count', `'group', 'fixed', 2`)],
      ['23503', instruction('kind, stitch_type_id, quantity', `'stitch', 99, 1`)],
      ['23503', `UPDATE recipes SET current_version_id = ${otherId} WHERE id = ${mine.recipeId}`],
      ['23503', `UPDATE executions SET cursor_step_id = ${foreignStep.id}
                 WHERE id = ${execution.id}`],
      ['23503', `UPDATE executions SET version_id = ${otherId}, cursor_step_id = NULL,
                 cursor_unit = NULL, cursor_pass = NULL, cursor_row = NULL
                 WHERE id = ${execution.id}`],
      ['23503', `INSERT INTO execution_loops (execution_id, version_id, step_id, unit)
                 VALUES (${execution.id}, ${versionId}, ${foreignStep.id}, 2)`],
    ];
    for (const [code, query] of cases) {
      await assert.rejects(pool.query(query), { code }, query);
    }
  });

  await t.test('excluir a receita ou a conta não deixa registros órfãos', async () => {
    const tables = [...CONTENT_TABLES, ...PROGRESS_TABLES, 'executions', 'recipes'];
    await pool.query('DELETE FROM users');
    assert.deepEqual(await counts(tables), tables.map(() => 0));

    for (const remove of ['recipe', 'user'] as const) {
      const { userId, recipeId } = await createRecipe();
      const first = (await repository.replace(recipeId, parseContent(fixtures.elephantExcerpts)))!;
      await createExecution(userId, recipeId, first);
      await repository.replace(recipeId, parseContent(fixtures.combined));
      assert.ok((await counts(tables)).every((total) => total > 0));

      if (remove === 'recipe') {
        await pool.query('DELETE FROM recipes WHERE id = $1', [recipeId]);
      } else {
        await pool.query('DELETE FROM users WHERE id = $1', [userId]);
      }
      assert.deepEqual(await counts(tables), tables.map(() => 0), remove);
    }
  });
});
