import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';

const stitch = (quantity: number) => ({ kind: 'stitch', stitchTypeId: 3, quantity });
const CONTENT = {
  sections: [
    {
      key: 'peca',
      name: 'Peça',
      units: 2,
      steps: [
        {
          kind: 'row',
          key: 'intervalo',
          rowCount: 3,
          instructions: [{
            kind: 'group', key: 'g', repeat: { mode: 'fixed', count: 2 },
            instructions: [{ ...stitch(5), key: 'a' }, { ...stitch(1), key: 'b' }],
          }],
        },
        {
          kind: 'row_block',
          key: 'bloco',
          repeat: { mode: 'fixed', count: 3 },
          steps: [
            { kind: 'row', key: 'x', instructions: [stitch(12)] },
            { kind: 'row', key: 'y', instructions: [stitch(12)] },
          ],
        },
      ],
    },
    {
      key: 'fim',
      name: 'Acabamento',
      steps: [
        {
          kind: 'row',
          key: 'borda',
          until: 'atingir 5 cm',
          instructions: [{
            kind: 'group', key: 'u', repeat: { mode: 'until', condition: 'fim' },
            instructions: [{ ...stitch(1), key: 'c' }],
          }],
        },
        { kind: 'guidance', key: 'arremate', text: 'Arremate', requiresCompletion: true },
      ],
    },
  ],
};

test('o andamento é gravado, retomado e protegido por revisão', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('executions');
  let closePool: (() => Promise<void>) | undefined;
  t.after(async () => {
    await closePool?.();
    await drop();
  });
  process.env.JWT_SECRET = 'segredo-somente-do-teste';
  process.env.JWT_EXPIRES_IN = '1h';
  const { createApp } = await import('../create-app');
  const { pool } = await import('../db');
  closePool = () => pool.end();
  t.mock.method(console, 'error', () => {});
  const app = createApp();

  const credentials = { email: 'execucao@example.com', password: 'senha-de-teste' };
  await request(app).post('/api/users').send({ name: 'Execução', ...credentials }).expect(201);
  const { token } = (await request(app).post('/api/login').send(credentials).expect(200)).body;
  const auth = (pending: request.Test) => pending.set('Authorization', `Bearer ${token}`);
  const get = async (url: string, status = 200) => (
    (await auth(request(app).get(`/api${url}`)).expect(status)).body
  );
  const post = async (url: string, body: object, status = 201) => (
    (await auth(request(app).post(`/api${url}`)).send(body).expect(status)).body
  );

  const empty = await post('/recipes', { title: 'Vazia', difficulty: 'Iniciante' });
  assert.equal(
    (await post('/executions', { recipeId: empty.id }, 409)).error.code,
    'RECIPE_CONTENT_EMPTY',
  );

  const recipe = await post('/recipes', { title: 'Peça', difficulty: 'Iniciante', content: CONTENT });
  const created = await post('/executions', { recipeId: recipe.id });
  assert.deepEqual(
    [created.status, created.progress, created.revision, typeof created.version_id],
    ['in_progress', null, 0, 'number'],
  );

  let state = await get(`/executions/${created.id}/state`);
  const act = async (action: object, status = 200) => {
    const body = await post(
      `/executions/${created.id}/actions`,
      { revision: state.revision, ...action },
      status,
    );
    if (status !== 200) return body;
    state = body;
    assert.deepEqual(await get(`/executions/${created.id}/state`), state);
    return body;
  };
  const advance = async (times: number) => {
    for (let index = 0; index < times; index += 1) await act({ type: 'advance' });
  };
  const place = () => {
    const { cursor } = state;
    if (!cursor) return 'fim';
    return [cursor.stepKey, cursor.unit, cursor.pass, cursor.row,
      state.row?.position?.innerKey, state.row?.position?.repetition].join('/');
  };

  assert.equal(place(), 'intervalo/1/1/1//');
  assert.equal(state.occurrences.filter((item: any) => item.sectionKey === 'peca').length, 18);

  await advance(2);
  assert.equal(place(), 'intervalo/1/1/1/a/2');
  assert.deepEqual(state.row.groups, { g: { repetitions: 1, conditionMet: false } });

  const before = state;
  const stale = await post(
    `/executions/${created.id}/actions`,
    { type: 'advance', revision: before.revision - 1 },
    409,
  );
  assert.equal(stale.error.code, 'EXECUTION_REVISION_CONFLICT');
  assert.equal(
    (await act({ type: 'end_condition', scope: 'rows' }, 409)).error.code,
    'EXECUTION_ACTION_NOT_ALLOWED',
  );
  assert.deepEqual(await get(`/executions/${created.id}/state`), before);

  const both = await Promise.all([1, 2].map(() => auth(
    request(app).post(`/api/executions/${created.id}/actions`),
  ).send({ type: 'advance', revision: state.revision })));
  assert.deepEqual(both.map(({ status }) => status).sort(), [200, 409]);
  state = await get(`/executions/${created.id}/state`);
  assert.equal(place(), 'intervalo/1/1/1/b/2');

  const versionId = state.versionId;
  await auth(request(app).put(`/api/recipes/${recipe.id}`)).send({
    title: 'Peça', difficulty: 'Iniciante',
    content: { baseVersionId: versionId, sections: [CONTENT.sections[1]] },
  }).expect(200);
  state = await get(`/executions/${created.id}/state`);
  assert.deepEqual(
    [state.outdated, state.versionId, state.content.sections.length, place()],
    [true, versionId, 2, 'intervalo/1/1/1/b/2'],
  );

  await act({ type: 'goto', to: { stepKey: 'borda', unit: 1, pass: 1, row: 1 } });
  await advance(2);
  await act({ type: 'end_condition', scope: 'instructions' });
  assert.equal(place(), 'borda/1/1/2//');
  assert.deepEqual(state.loops, [{ stepKey: 'borda', unit: 1, rounds: 2, ended: false }]);
  await act({ type: 'end_condition', scope: 'rows' });
  assert.equal(place(), 'arremate/1/1///');
  assert.equal(state.loops[0].rounds, 1);
  assert.equal(state.progress, 5);

  await act({ type: 'complete_guidance' });
  assert.equal(place(), 'intervalo/1/1/1/b/2');
  for (const item of state.occurrences.filter((entry: any) => !entry.completed)) {
    await act({
      type: 'complete_row',
      at: { stepKey: item.stepKey, unit: item.unit, pass: item.pass, row: item.row },
    });
  }
  assert.deepEqual(
    [state.completed, state.progress, state.completedItems, state.totalItems],
    [true, 100, 20, 20],
  );
  const finished = await get(`/executions/${created.id}`);
  assert.deepEqual([finished.status, finished.progress], ['completed', 100]);
  assert.ok(finished.completed_at);
  assert.deepEqual(await get(`/executions/${created.id}/progress`), {
    execution_id: created.id, completed_items: 20, total_items: 20, progress: 100,
  });

  const timeline = await get(`/executions/${created.id}/timeline`);
  assert.deepEqual([timeline.items.length, timeline.undatedItems], [20, 0]);
  assert.equal(timeline.completedAt, finished.completed_at);
  const dates = timeline.items.map((item: any) => Date.parse(item.completedAt));
  assert.deepEqual(dates, [...dates].sort((first, second) => second - first));

  const { saveState } = await import('./execution-state.repository');
  const { rows: [kept] } = await pool.query(
    `SELECT p.*, i.id AS instruction_id FROM execution_rows p
     JOIN row_instructions i ON i.step_id = p.step_id
     WHERE p.execution_id = $1 AND p.status = 'completed' LIMIT 1`,
    [created.id],
  );
  const past = new Date('2020-05-05T12:00:00.000Z');
  await pool.query(
    `UPDATE execution_rows SET completed_at = $5
     WHERE execution_id = $1 AND step_id = $2 AND unit = $3 AND pass = $4 AND row_index = $6`,
    [created.id, kept.step_id, kept.unit, kept.pass, past, kept.row_index],
  );
  const row = {
    stepKey: 'p', unit: kept.unit, pass: kept.pass, row: kept.row_index,
    status: 'completed' as const, position: null, groups: {},
  };
  const only = (groups: Record<string, { repetitions: number; conditionMet: boolean }>) => ({
    cursor: null, rows: [{ ...row, groups }], guidances: [], loops: [],
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await saveState(client, created.id, versionId, only({}), only({ i: { repetitions: 1, conditionMet: false } }), {
      stepId: new Map([['p', kept.step_id]]),
      stepKey: new Map(),
      instructionId: new Map([['i', kept.instruction_id]]),
      instructionKey: new Map(),
    });
    const { rows: [rewritten] } = await client.query(
      `SELECT completed_at FROM execution_rows
       WHERE execution_id = $1 AND step_id = $2 AND unit = $3 AND pass = $4 AND row_index = $5`,
      [created.id, kept.step_id, kept.unit, kept.pass, kept.row_index],
    );
    assert.deepEqual(rewritten.completed_at, past);
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }

  await act({ type: 'restart_unit', sectionKey: 'peca', unit: 2 });
  assert.equal((await get(`/executions/${created.id}/timeline`)).items.length, 11);
  assert.deepEqual([state.completedItems, state.progress, state.completed], [11, 55, false]);
  assert.equal((await get(`/executions/${created.id}`)).completed_at, null);

  await act({ type: 'reopen_condition', scope: 'rows', stepKey: 'borda', unit: 1 });
  assert.equal(state.progress, null);

  const empty2 = { items: [], total: 0, counts: { in_progress: 0, completed: 0 } };
  const listed = await get(`/executions?recipeId=${recipe.id}&status=in_progress&search=PECA&limit=1`);
  assert.deepEqual(
    [listed.items.map((item: any) => item.id), listed.total, listed.counts],
    [[created.id], 1, { in_progress: 1, completed: 0 }],
  );
  assert.equal((await get('/executions?status=completed')).items.length, 0);
  assert.deepEqual(await get('/executions?search=%25'), empty2);
  assert.equal((await get('/executions?offset=1')).items.length, 0);

  const second = await post('/executions', { recipeId: recipe.id });
  assert.notEqual(second.version_id, versionId);
  await auth(request(app).delete(`/api/executions/${created.id}`)).expect(204);
  for (const table of ['execution_rows', 'execution_groups', 'execution_guidances', 'execution_loops']) {
    const { rows } = await pool.query(`SELECT count(*)::int AS total FROM ${table}`);
    assert.equal(rows[0].total, 0, table);
  }

  await auth(request(app).delete(`/api/recipes/${recipe.id}`)).expect(204);
  await get(`/executions/${second.id}/state`, 404);
  await auth(request(app).delete(`/api/trash/recipes/${recipe.id}`)).expect(204);

  const long = await post('/recipes', {
    title: 'Longa',
    difficulty: 'Iniciante',
    content: {
      sections: [{
        name: 'Manta',
        steps: [
          { kind: 'row', key: 'longa', rowCount: 1000, instructions: [{ kind: 'stitch', stitchTypeId: 3, quantity: 1 }] },
          { kind: 'guidance', key: 'fim', text: 'Arremate', requiresCompletion: true },
        ],
      }],
    },
  });
  const manta = await post('/executions', { recipeId: long.id });
  let revision = 0;
  const send = async (action: object) => {
    const body = await post(`/executions/${manta.id}/actions`, { revision, ...action }, 200);
    revision = body.revision;
    return body;
  };
  const timelineOf = () => get(`/executions/${manta.id}/timeline`);

  await send({ type: 'complete_row' });
  const [first] = (await timelineOf()).items;
  const started = Date.now();
  const all = await send({ type: 'complete_guidance', at: { stepKey: 'fim', unit: 1, pass: 1, row: null } });
  t.diagnostic(`1000 itens concluídos em ${Date.now() - started} ms`);
  assert.deepEqual([all.completedItems, all.completed], [1001, true]);
  const chained = (await timelineOf()).items;
  assert.equal(chained.length, 1001);
  assert.deepEqual(chained.at(-1), first);
  assert.deepEqual(chained.slice(0, 3).map((item: any) => [item.stepKey, item.row]), [['fim', null], ['longa', 1000], ['longa', 999]]);

  const undoing = Date.now();
  const undone = await send({ type: 'uncomplete_row', at: { stepKey: 'longa', unit: 1, pass: 1, row: 1 } });
  t.diagnostic(`1000 itens desmarcados em ${Date.now() - undoing} ms`);
  assert.deepEqual([undone.completedItems, (await timelineOf()).items.length], [0, 0]);
});
