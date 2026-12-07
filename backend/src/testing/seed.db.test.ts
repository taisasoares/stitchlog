import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import request from 'supertest';
import { createTempDatabase, requiresDatabase } from './temp-database';

test('a seed popula um banco recém-migrado e pode ser repetida', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('seed');
  let closePool: (() => Promise<void>) | undefined;
  t.after(async () => {
    await closePool?.();
    await drop();
  });
  assert.match(new URL(process.env.DATABASE_URL!).pathname, /^\/stitchlog_seed_/);
  process.env.JWT_SECRET = 'segredo-somente-do-teste';
  process.env.JWT_EXPIRES_IN = '1h';
  const seed = () => execFileSync(process.execPath, [require.resolve('tsx/cli'), 'seed.ts'], {
    cwd: path.resolve(__dirname, '../..'),
    env: process.env,
    stdio: 'pipe',
  });

  seed();
  seed();

  const { createApp } = await import('../create-app');
  const { pool } = await import('../db');
  closePool = () => pool.end();
  const app = createApp();

  const summary = [];
  for (const name of ['taisa', 'gabriel']) {
    const { body: session } = await request(app)
      .post('/api/login')
      .send({ email: `${name}@example.com`, password: 'stitchlog123' })
      .expect(200);
    const get = async (url: string) => (await request(app)
      .get(`/api${url}`)
      .set('Authorization', `Bearer ${session.token}`)
      .expect(200)).body;

    const recipes = await get('/recipes');
    for (const recipe of recipes.items) {
      assert.ok((await get(`/recipes/${recipe.id}/content`)).sections.length > 0, recipe.title);
    }
    const executions = await get('/executions');
    for (const execution of executions.items) {
      const state = await get(`/executions/${execution.id}/state`);
      assert.ok(state.completedItems > 0);
      assert.ok((await get(`/executions/${execution.id}/timeline`)).items.length > 0);
    }
    summary.push([
      recipes.total,
      (await get('/categories')).length,
      (await get('/tags')).length,
      (await get('/materials')).length,
      (await get(`/users/${session.user.id}/favorites`)).length,
      executions.total,
    ]);
  }
  assert.deepEqual(summary, [[2, 2, 3, 5, 1, 1], [1, 2, 2, 2, 1, 0]]);
});
