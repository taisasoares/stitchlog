import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { fakeRecipeAccess } from '../access/recipe-access.fake';
import { errorHandler } from '../errors/errorHandler';
import { Tag } from './tags.entity';
import { TagsController } from './tags.controller';
import { TagsService } from './tags.service';
import { createFlowApp } from '../testing/flow-app';


type TagsRepositoryStub = ConstructorParameters<typeof TagsService>[0];

function createTestApp() {
  const tags = new Map<number, Tag>([
    [1, new Tag(1, 'Fácil')],
    [2, new Tag(2, 'Rápido')],
    [9, new Tag(9, 'Presente')],
  ]);
  const tagOwners = new Map<number, number>([[1, 7], [2, 7], [9, 8]]);
  const recipeOwners = new Map([[10, 7], [11, 7], [12, 8]]);
  const links = new Set(['10:1', '10:2', '11:1']);
  let nextId = 10;
  const ownedBy = (userId: number) => [...tags.values()].filter(
    (tag) => tagOwners.get(tag.id) === userId,
  );
  const find = (id: number, userId: number) => ownedBy(userId).find(
    (tag) => tag.id === id,
  ) ?? null;

  const repository: TagsRepositoryStub = {
    findAll: async (userId) => ownedBy(userId),
    findById: async (id, userId) => find(id, userId),
    findByName: async (name, userId) => ownedBy(userId).find(
      (tag) => tag.name.toLowerCase() === name.toLowerCase(),
    ) ?? null,
    create: async (userId, { name }) => {
      const tag = new Tag(nextId++, name);
      tags.set(tag.id, tag);
      tagOwners.set(tag.id, userId);
      return tag;
    },
    update: async (id, userId, { name }) => {
      const tag = find(id, userId);
      if (!tag) return null;
      tag.name = name;
      return tag;
    },
    reorder: async () => true,
    delete: async (id, userId) => {
      if (!find(id, userId)) return false;
      tags.delete(id);
      for (const link of links) {
        if (link.endsWith(`:${id}`)) links.delete(link);
      }
      return true;
    },
    findByRecipeId: async (recipeId) => [...links]
      .filter((link) => link.startsWith(`${recipeId}:`))
      .map((link) => tags.get(Number(link.split(':')[1])))
      .filter((tag): tag is Tag => tag !== undefined),
    attachToRecipe: async (_userId, recipeId, tagId) => { links.add(`${recipeId}:${tagId}`); },
    detachFromRecipe: async (_userId, recipeId, tagId) => {
      links.delete(`${recipeId}:${tagId}`);
    },
  };

  const service = new TagsService(repository, fakeRecipeAccess(recipeOwners));
  const controller = new TagsController(service);
  const { app, authenticate } = createFlowApp();
  app.get('/api/tags', authenticate, controller.getAll);
  app.get('/api/tags/:id', authenticate, controller.getById);
  app.post('/api/tags', authenticate, controller.create);
  app.put('/api/tags/:id', authenticate, controller.update);
  app.delete('/api/tags/:id', authenticate, controller.remove);
  app.get('/api/recipes/:recipeId/tags', authenticate, controller.getRecipeTags);
  app.post('/api/recipes/:recipeId/tags/:tagId', authenticate, controller.attachToRecipe);
  app.delete('/api/recipes/:recipeId/tags/:tagId', authenticate, controller.detachFromRecipe);
  app.use(errorHandler);

  return app;
}

test('GET /api/tags/:id returns a tag and validates the ID', async () => {
  const app = createTestApp();

  assert.equal((await request(app).get('/api/tags/1').expect(200)).body.name, 'Fácil');
  assert.equal(
    (await request(app).get('/api/tags/invalid').expect(400)).body.error.code,
    'INVALID_TAG_ID',
  );
  assert.equal(
    (await request(app).get('/api/tags/999').expect(404)).body.error.code,
    'TAG_NOT_FOUND',
  );
});

test('POST and PUT normalize tag names and reject duplicates', async () => {
  const app = createTestApp();

  const created = await request(app).post('/api/tags')
    .send({ name: '  Presente  ' })
    .expect(201);
  assert.equal(created.body.name, 'Presente');

  assert.equal(
    (await request(app).post('/api/tags')
      .send({ name: 'fácil' })
      .expect(409)).body.error.code,
    'TAG_ALREADY_EXISTS',
  );

  const updated = await request(app).put(`/api/tags/${created.body.id}`)
    .send({ name: '  Presente rápido  ' })
    .expect(200);
  assert.equal(updated.body.name, 'Presente rápido');
});

test('tags support N:N association, ownership, detachment and safe deletion', async () => {
  const app = createTestApp();

  assert.deepEqual(
    (await request(app).get('/api/recipes/10/tags').expect(200)).body
      .map((tag: { name: string }) => tag.name),
    ['Fácil', 'Rápido'],
  );
  assert.equal((await request(app).get('/api/recipes/11/tags').expect(200)).body[0].name, 'Fácil');

  await request(app).post('/api/recipes/10/tags/1').expect(204);
  await request(app).delete('/api/recipes/10/tags/1').expect(204);
  assert.deepEqual(
    (await request(app).get('/api/recipes/10/tags').expect(200)).body
      .map((tag: { name: string }) => tag.name),
    ['Rápido'],
  );


  await request(app).delete('/api/tags/1').expect(204);
  await request(app).get('/api/recipes/11/tags').expect(200, []);
});

test('tags and recipes of another user are invisible and cannot be linked', async () => {
  const app = createTestApp();

  const list = await request(app).get('/api/tags').expect(200);
  assert.deepEqual(list.body.map((tag: { id: number }) => tag.id), [1, 2]);
  await request(app).get('/api/tags/9').expect(404);
  await request(app).put('/api/tags/9').send({ name: 'Invadida' }).expect(404);
  await request(app).delete('/api/tags/9').expect(404);

  for (const response of [
    await request(app).get('/api/recipes/12/tags').expect(404),
    await request(app).post('/api/recipes/12/tags/1').expect(404),
    await request(app).delete('/api/recipes/12/tags/1').expect(404),
  ]) {
    assert.equal(response.body.error.code, 'RECIPE_NOT_FOUND');
  }
  assert.equal(
    (await request(app).post('/api/recipes/10/tags/9').expect(404)).body.error.code,
    'TAG_NOT_FOUND',
  );
});
