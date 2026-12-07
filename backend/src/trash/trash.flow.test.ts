import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { errorHandler } from '../errors/errorHandler';
import { TrashController } from './trash.controller';
import { TrashedRecipe } from './trash.entity';
import { TrashService } from './trash.service';
import { createFlowApp } from '../testing/flow-app';

const CREATED_AT = new Date('2026-01-01T00:00:00.000Z');
const DELETED_AT = new Date('2026-01-05T00:00:00.000Z');
type RepositoryStub = ConstructorParameters<typeof TrashService>[0];

function trashed(id: number) {
  return new TrashedRecipe(
    id, `Receita ${id}`, null, 'Iniciante', null, null, CREATED_AT, DELETED_AT,
  );
}

function createTestApp() {
  const trash = new Map([[1, trashed(1)], [2, trashed(2)], [9, trashed(9)]]);
  const owners = new Map([[1, 7], [2, 7], [9, 8]]);
  const removedFiles: string[] = [];
  const find = (id: number, userId: number) => trash.has(id) && owners.get(id) === userId;
  const repository: RepositoryStub = {
    findAll: async (userId) => [...trash.values()].filter(
      (recipe) => owners.get(recipe.id) === userId,
    ),
    restore: async (id, userId) => find(id, userId) && trash.delete(id),
    deletePermanently: async (id, userId) => find(id, userId) && trash.delete(id),
  };
  const service = new TrashService(
    repository,
    {
      findByRecipeId: async (recipeId) => ({
        recipeId,
        filename: `${recipeId}.png`,
        mimeType: 'image/png',
        updatedAt: CREATED_AT,
      }),
    },
    { delete: async (filename) => { removedFiles.push(filename); } },
  );
  const controller = new TrashController(service);
  const { app, authenticate } = createFlowApp();
  app.get('/api/trash/recipes', authenticate, controller.list);
  app.post('/api/trash/recipes/:id/restore', authenticate, controller.restore);
  app.delete('/api/trash/recipes/:id', authenticate, controller.remove);
  app.use(errorHandler);
  return { app, trash, removedFiles };
}

test('lists, restores and permanently deletes own trashed recipes', async () => {
  const { app, removedFiles } = createTestApp();

  const list = await request(app).get('/api/trash/recipes').expect(200);
  assert.deepEqual(list.body.map((recipe: { id: number }) => recipe.id), [1, 2]);
  assert.equal(list.body[0].deleted_at, DELETED_AT.toISOString());
  assert.equal('creator_id' in list.body[0] || 'creator_name' in list.body[0], false);

  await request(app).post('/api/trash/recipes/1/restore').expect(204);
  await request(app).post('/api/trash/recipes/1/restore').expect(404);
  assert.deepEqual(removedFiles, []);

  await request(app).delete('/api/trash/recipes/2').expect(204);
  assert.deepEqual(removedFiles, ['2.png']);
  await request(app).get('/api/trash/recipes').expect(200, []);
  await request(app).post('/api/trash/recipes/abc/restore').expect(400);
});

test('another account cannot restore or delete, and its image is preserved', async () => {
  const { app, trash, removedFiles } = createTestApp();

  await request(app).post('/api/trash/recipes/9/restore').expect(404);
  await request(app).delete('/api/trash/recipes/9').expect(404);

  assert.ok(trash.has(9));
  assert.deepEqual(removedFiles, []);
});
