import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { errorHandler } from '../errors/errorHandler';
import { CategoriesController } from './categories.controller';
import { Category } from './categories.entity';
import { CategoriesService } from './categories.service';
import { createFlowApp } from '../testing/flow-app';


type RepositoryStub = ConstructorParameters<typeof CategoriesService>[0];

function createTestApp() {
  const owners = new Map<number, number>([[1, 7], [2, 7], [9, 8]]);
  const categories = new Map<number, Category>([
    [1, new Category(1, 'Amigurumi')],
    [2, new Category(2, 'Vestuário')],
    [9, new Category(9, 'Decoração')],
  ]);
  let nextId = 10;
  const ownedBy = (userId: number) => [...categories.values()].filter(
    (category) => owners.get(category.id) === userId,
  );
  const find = (id: number, userId: number) => ownedBy(userId).find(
    (category) => category.id === id,
  ) ?? null;

  const repository: RepositoryStub = {
    findAll: async (userId) => ownedBy(userId),
    findById: async (id, userId) => find(id, userId),
    findByName: async (name, userId) => ownedBy(userId).find(
      (category) => category.name.toLowerCase() === name.toLowerCase(),
    ) ?? null,
    create: async (userId, { name }) => {
      const category = new Category(nextId++, name);
      categories.set(category.id, category);
      owners.set(category.id, userId);
      return category;
    },
    update: async (id, userId, { name }) => {
      const category = find(id, userId);
      if (!category) return null;
      category.name = name;
      return category;
    },
    delete: async (id, userId) => find(id, userId) !== null && categories.delete(id),
    reorder: async (userId, ids) => {
      const own = ownedBy(userId);
      if (own.length !== ids.length || !own.every(({ id }) => ids.includes(id))) return false;
      for (const id of ids) {
        const category = categories.get(id)!;
        categories.delete(id);
        categories.set(id, category);
      }
      return true;
    },
  };

  const controller = new CategoriesController(new CategoriesService(repository));
  const { app, authenticate } = createFlowApp();
  app.get('/api/categories', authenticate, controller.getAll);
  app.get('/api/categories/:id', authenticate, controller.getById);
  app.post('/api/categories', authenticate, controller.create);
  app.put('/api/categories/order', authenticate, controller.reorder);
  app.put('/api/categories/:id', authenticate, controller.update);
  app.delete('/api/categories/:id', authenticate, controller.remove);
  app.use(errorHandler);

  return { app, categories };
}

test('GET /api/categories/:id returns a category and validates the ID', async () => {
  const { app } = createTestApp();
  const response = await request(app).get('/api/categories/1').expect(200);

  assert.equal(response.body.name, 'Amigurumi');
  assert.equal(
    (await request(app).get('/api/categories/invalid').expect(400)).body.error.code,
    'INVALID_CATEGORY_ID',
  );
  assert.equal(
    (await request(app).get('/api/categories/999').expect(404)).body.error.code,
    'CATEGORY_NOT_FOUND',
  );
});

test('POST and PUT normalize names and reject invalid or duplicate values', async () => {
  const { app } = createTestApp();

  const created = await request(app).post('/api/categories')
    .send({ name: '  Decoração  ' })
    .expect(201);
  assert.equal(created.body.name, 'Decoração');

  assert.equal(
    (await request(app).post('/api/categories')
      .send({ name: '   ' })
      .expect(400)).body.error.code,
    'INVALID_CATEGORY_DATA',
  );

  assert.equal(
    (await request(app).post('/api/categories')
      .send({ name: 'amigurumi' })
      .expect(409)).body.error.code,
    'CATEGORY_ALREADY_EXISTS',
  );

  assert.equal(
    (await request(app).put('/api/categories/2')
      .send({ name: 'AMIGURUMI' })
      .expect(409)).body.error.code,
    'CATEGORY_ALREADY_EXISTS',
  );

  const updated = await request(app).put('/api/categories/2')
    .send({ name: '  Vestuário  ' })
    .expect(200);
  assert.equal(updated.body.name, 'Vestuário');
});

test('DELETE removes own categories', async () => {
  const { app } = createTestApp();

  await request(app).delete('/api/categories/1').expect(204);
  await request(app).get('/api/categories/1').expect(404);
});

test('categories of another user are invisible and untouchable', async () => {
  const { app, categories } = createTestApp();

  const list = await request(app).get('/api/categories').expect(200);
  assert.deepEqual(list.body.map((category: { id: number }) => category.id), [1, 2]);
  await request(app).get('/api/categories/9').expect(404);
  await request(app).put('/api/categories/9').send({ name: 'Invadida' }).expect(404);
  await request(app).delete('/api/categories/9').expect(404);
  assert.equal(categories.get(9)?.name, 'Decoração');
});

test('PUT /api/categories/order saves the order of exactly the own categories', async () => {
  const { app } = createTestApp();
  const order = (ids: unknown) => request(app).put('/api/categories/order').send({ ids });
  const listed = async () => (await request(app).get('/api/categories').expect(200))
    .body.map((category: { id: number }) => category.id);

  await order([2, 1]).expect(204);
  assert.deepEqual(await listed(), [2, 1]);

  for (const ids of [undefined, '1,2', [1, 1], [1, '2'], [0, 1], [1.5, 2]]) {
    assert.equal((await order(ids).expect(400)).body.error.code, 'INVALID_CATALOG_ORDER');
  }
  for (const ids of [[1], [1, 2, 3], [1, 9]]) {
    assert.equal((await order(ids).expect(409)).body.error.code, 'CATALOG_ORDER_OUTDATED');
  }
  assert.deepEqual(await listed(), [2, 1]);
});
