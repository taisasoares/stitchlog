import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { fakeRecipeAccess } from '../access/recipe-access.fake';
import { errorHandler } from '../errors/errorHandler';
import { Execution } from './executions.entity';
import { ExecutionsController } from './executions.controller';
import { ExecutionsService } from './executions.service';
import { createFlowApp } from '../testing/flow-app';

const STARTED_AT = new Date('2026-01-01T10:00:00.000Z');
type RepositoryStub = ConstructorParameters<typeof ExecutionsService>[0];
type TrackerStub = ConstructorParameters<typeof ExecutionsService>[2];

const execution = (id: number, recipeId: number) => new Execution(
  id, recipeId, 'Receita', 'in_progress', 0,
  STARTED_AT, STARTED_AT, null, 1, 0,
);

function createTestApp() {
  const stored = [execution(1, 20)];
  const owners = new Map([[1, 8]]);
  const find = (id: number, userId: number) => stored.find(
    (item) => item.id === id && owners.get(id) === userId,
  ) ?? null;
  const repository: RepositoryStub = {
    findAll: async (userId) => {
      const items = stored.filter((item) => owners.get(item.id) === userId);
      return { items, total: items.length, counts: { in_progress: items.length, completed: 0 } };
    },
    findById: async (id, userId) => find(id, userId),
    findCompletedItems: async () => [
      { type: 'row', stepKey: 'a', unit: 1, pass: 1, row: 2, completedAt: new Date('2026-01-02T10:00:00.000Z') },
      { type: 'guidance', stepKey: 'b', unit: 1, pass: 1, row: null, completedAt: null },
    ],
    delete: async (id, userId) => {
      const found = find(id, userId);
      if (found) stored.splice(stored.indexOf(found), 1);
      return Boolean(found);
    },
  };
  const tracker: TrackerStub = {
    start: async (userId, recipeId) => {
      if (recipeId !== 10) return null;
      stored.push(execution(2, recipeId));
      owners.set(2, userId);
      return 2;
    },
    read: async () => { throw new Error('não deveria ser chamado'); },
    act: async () => { throw new Error('não deveria ser chamado'); },
  };

  const controller = new ExecutionsController(new ExecutionsService(
    repository,
    fakeRecipeAccess(new Map([[10, 7], [11, 7], [20, 8]])),
    tracker,
  ));
  const { app, authenticate } = createFlowApp();
  app.get('/api/executions', authenticate, controller.getAll);
  app.get('/api/executions/:id', authenticate, controller.getById);
  app.get('/api/executions/:id/timeline', authenticate, controller.getTimeline);
  app.post('/api/executions', authenticate, controller.create);
  app.post('/api/executions/:id/actions', authenticate, controller.act);
  app.delete('/api/executions/:id', authenticate, controller.remove);
  app.use(errorHandler);
  return app;
}

test('starts, reads and deletes the own execution', async () => {
  const app = createTestApp();

  const created = await request(app)
    .post('/api/executions')
    .send({ recipeId: 10, status: 'completed', progress: 100 })
    .expect(201);
  assert.deepEqual([created.body.status, created.body.progress], ['in_progress', 0]);

  const { body } = await request(app).get('/api/executions/2').expect(200);
  assert.equal('user_id' in body || 'user_name' in body, false);
  await request(app).get('/api/executions/2/timeline').expect(200, {
    startedAt: STARTED_AT.toISOString(),
    completedAt: null,
    undatedItems: 1,
    items: [{ type: 'row', stepKey: 'a', unit: 1, pass: 1, row: 2, completedAt: '2026-01-02T10:00:00.000Z' }],
  });
  await request(app).delete('/api/executions/2').expect(204);
  await request(app).get('/api/executions/2').expect(404);
});

test('executions and recipes of another user answer as not found', async () => {
  const app = createTestApp();

  await request(app).get('/api/executions')
    .expect(200, { items: [], total: 0, counts: { in_progress: 0, completed: 0 } });
  await request(app).get('/api/executions/1').expect(404);
  await request(app).get('/api/executions/1/timeline').expect(404);
  await request(app).delete('/api/executions/1').expect(404);
  assert.equal(
    (await request(app).post('/api/executions').send({ recipeId: 20 }).expect(404))
      .body.error.code,
    'RECIPE_NOT_FOUND',
  );
});

test('a recipe without a step by step cannot be executed', async () => {
  const response = await request(createTestApp())
    .post('/api/executions')
    .send({ recipeId: 11 })
    .expect(409);
  assert.equal(response.body.error.code, 'RECIPE_CONTENT_EMPTY');
});

test('invalid input is rejected before reaching the service', async () => {
  const app = createTestApp();
  for (const query of [{ status: 'done' }, { recipeId: 'x' }, { limit: 101 }, { search: 'a'.repeat(201) }]) {
    const response = await request(app).get('/api/executions').query(query).expect(400);
    assert.equal(response.body.error.code, 'INVALID_EXECUTION_FILTERS', JSON.stringify(query));
  }
  for (const body of [{}, { recipeId: '10' }, { recipeId: 0 }]) {
    const response = await request(app).post('/api/executions').send(body).expect(400);
    assert.equal(response.body.error.code, 'INVALID_EXECUTION_DATA');
  }
  for (const body of [
    {},
    { type: 'advance' },
    { type: 'advance', revision: -1 },
    { type: 'jump', revision: 0 },
    { type: 'goto', revision: 0, to: { stepKey: 'a', unit: 0, pass: 1 } },
    { type: 'end_condition', revision: 0 },
    { type: 'complete_row', revision: 0, at: { stepKey: 'a' } },
  ]) {
    const response = await request(app).post('/api/executions/2/actions').send(body).expect(400);
    assert.equal(response.body.error.code, 'INVALID_EXECUTION_ACTION', JSON.stringify(body));
  }
});
