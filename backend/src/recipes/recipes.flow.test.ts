import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { fakeRecipeAccess } from '../access/recipe-access.fake';
import { Category } from '../categories/categories.entity';
import { errorHandler } from '../errors/errorHandler';
import { RecipesController } from './recipes.controller';
import { Recipe } from './recipes.entity';
import { RecipesService } from './recipes.service';

const validRecipeInput = {
  title: 'Receita atualizada',
  description: 'Descrição atualizada.',
  difficulty: 'Intermediário',
  categoryId: 1,
};

const OWNER_ID = 7;

function createTestApp() {
  let recipe: Recipe | null = new Recipe(
    1,
    'Amigurumi de coelho',
    'Receita para iniciantes.',
    'Iniciante',
    1,
    'Amigurumi',
    new Date('2026-01-01T00:00:00.000Z'),
  );
  const service = new RecipesService({
    findAll: async (userId, filters) => {
      const none = { items: [], total: 0 };
      if (!recipe || userId !== OWNER_ID) return none;
      const activeFilters = filters ?? {};
      assert.ok([undefined, 'title_asc'].includes(activeFilters.sort));
      if (activeFilters.search
        && !recipe.title.toLowerCase().includes(activeFilters.search.toLowerCase())) {
        return none;
      }
      if (activeFilters.categoryId
        && recipe.category_id !== activeFilters.categoryId) return none;
      if (activeFilters.difficulty
        && recipe.difficulty !== activeFilters.difficulty) return none;
      if (activeFilters.tagId && activeFilters.tagId !== 2) return none;
      return { items: [recipe], total: 1 };
    },
    findById: async (id, userId) => id === 1 && userId === 7 ? recipe : null,
    create: async (data) => {
      assert.equal(data.userId, 7);
      return new Recipe(
        2,
        data.title,
        data.description,
        data.difficulty,
        data.categoryId,
        data.categoryId === null ? null : 'Amigurumi',
        new Date('2026-01-02T00:00:00.000Z'),
      );
    },
    update: async (id, userId, data) => {
      assert.equal(id, 1);
      assert.equal(userId, 7);
      return new Recipe(
        id,
        data.title,
        data.description,
        data.difficulty,
        data.categoryId,
        'Amigurumi',
        new Date('2026-01-01T00:00:00.000Z'),
      );
    },
    moveToTrash: async (id, userId) => {
      if (id !== 1 || userId !== 7 || !recipe) return false;
      recipe = null;
      return true;
    },
  }, {
    findById: async (id, userId) => (id === 1 && userId === 7) || (id === 5 && userId === 8)
      ? new Category(id, 'Amigurumi')
      : null,
  }, fakeRecipeAccess(new Map([[1, 7], [2, 8]])));
  const controller = new RecipesController(service);
  const app = express();
  const authenticate = (
    req: express.Request,
    _res: express.Response,
    next: express.NextFunction,
  ) => {
    req.auth = { userId: 7 };
    next();
  };

  app.use(express.json());
  app.get('/api/recipes', authenticate, controller.getAll);
  app.get('/api/recipes/:id', authenticate, controller.getById);
  app.post('/api/recipes', authenticate, controller.create);
  app.put('/api/recipes/:id', authenticate, controller.update);
  app.delete('/api/recipes/:id', authenticate, controller.remove);
  app.use(errorHandler);

  return app;
}

test('GET lists, filters and validates recipes', async () => {
  const app = createTestApp();
  const response = await request(app).get('/api/recipes/1').expect(200);

  assert.deepEqual(response.body, {
    id: 1,
    title: 'Amigurumi de coelho',
    description: 'Receita para iniciantes.',
    difficulty: 'Iniciante',
    category_id: 1,
    category: 'Amigurumi',
    created_at: '2026-01-01T00:00:00.000Z',
  });
  assert.equal(
    (await request(app).get('/api/recipes/abc').expect(400)).body.error.code,
    'INVALID_RECIPE_ID',
  );
  assert.equal(
    (await request(app).get('/api/recipes/999').expect(404)).body.error.code,
    'RECIPE_NOT_FOUND',
  );
  assert.equal((await request(app)
    .get('/api/recipes')
    .query({ search: 'coelho', categoryId: 1, difficulty: 'Iniciante', tagId: 2 })
    .expect(200)).body.total, 1);
  await request(app).get('/api/recipes').query({ search: 'manta' }).expect(200, { items: [], total: 0 });
  await request(app).get('/api/recipes').query({ limit: 100, offset: 5, favorites: 'true' }).expect(200);
  for (const query of [{ limit: 0 }, { limit: 101 }, { limit: '1.5' }, { offset: -1 }, { favorites: '1' }]) {
    assert.equal(
      (await request(app).get('/api/recipes').query(query).expect(400)).body.error.code,
      'INVALID_RECIPE_FILTERS',
      JSON.stringify(query),
    );
  }
  assert.equal(
    (await request(app).get('/api/recipes').query({ tagId: 'invalid' }).expect(400))
      .body.error.code,
    'INVALID_RECIPE_FILTERS',
  );
  await request(app).get('/api/recipes').query({ sort: 'title_asc' }).expect(200);
  for (const sort of ['title', 'r.title; DROP TABLE recipes', ['recent', 'oldest']]) {
    assert.equal(
      (await request(app).get('/api/recipes').query({ sort }).expect(400)).body.error.code,
      'INVALID_RECIPE_FILTERS',
    );
  }
  assert.equal(
    (await request(app).get('/api/recipes').query({ difficulty: 'Fácil' }).expect(400))
      .body.error.code,
    'INVALID_RECIPE_FILTERS',
  );
});

test('POST creates a recipe and rejects invalid data or category', async () => {
  const app = createTestApp();
  const response = await request(app).post('/api/recipes')
    .send({
      title: 'Nova receita',
      description: 'Descrição da receita.',
      difficulty: 'Iniciante',
      categoryId: 1,
    })
    .expect(201);

  assert.equal(response.body.title, 'Nova receita');
  assert.equal(response.body.category, 'Amigurumi');
  assert.equal(
    (await request(app).post('/api/recipes')
      .send({ description: 'Sem título.', categoryId: 1 })
      .expect(400)).body.error.code,
    'INVALID_RECIPE_DATA',
  );
  assert.equal(
    (await request(app).post('/api/recipes')
      .send({ title: 'Nova receita', difficulty: 'Iniciante', categoryId: 999 })
      .expect(404)).body.error.code,
    'CATEGORY_NOT_FOUND',
  );
  assert.equal(
    (await request(app).post('/api/recipes')
      .send({ title: 'Nova receita', difficulty: 'Fácil', categoryId: 1 })
      .expect(400)).body.error.code,
    'INVALID_RECIPE_DATA',
  );
});

test('a description longer than 5000 characters is rejected', async () => {
  const app = createTestApp();
  const send = (description: string) => request(app)
    .post('/api/recipes')
    .send({ ...validRecipeInput, description });

  await send('a'.repeat(5000)).expect(201);
  const response = await send('a'.repeat(5001)).expect(400);
  assert.equal(response.body.error.code, 'INVALID_RECIPE_DATA');
  assert.match(response.body.error.message, /5000/);
});

test('PUT and DELETE enforce ownership and persist changes', async () => {
  const app = createTestApp();

  assert.equal(
    (await request(app).put('/api/recipes/1')
      .send(validRecipeInput)
      .expect(200)).body.title,
    'Receita atualizada',
  );
  assert.equal(
    (await request(app).put('/api/recipes/999')
      .send(validRecipeInput)
      .expect(404)).body.error.code,
    'RECIPE_NOT_FOUND',
  );
  await request(app).delete('/api/recipes/999').expect(404);
  await request(app).delete('/api/recipes/1').expect(204);
  await request(app).get('/api/recipes/1').expect(404);
});

test('recipes and categories of another user answer as not found', async () => {
  const app = createTestApp();

  for (const response of [
    await request(app).get('/api/recipes/2').expect(404),
    await request(app).put('/api/recipes/2').send(validRecipeInput).expect(404),
    await request(app).delete('/api/recipes/2').expect(404),
  ]) {
    assert.equal(response.body.error.code, 'RECIPE_NOT_FOUND');
  }

  for (const response of [
    await request(app).post('/api/recipes')
      .send({ ...validRecipeInput, categoryId: 5 }).expect(404),
    await request(app).put('/api/recipes/1')
      .send({ ...validRecipeInput, categoryId: 5 }).expect(404),
  ]) {
    assert.equal(response.body.error.code, 'CATEGORY_NOT_FOUND');
  }
});

test('a recipe can be created without a category', async () => {
  const app = createTestApp();

  for (const body of [
    { title: 'Sem categoria', difficulty: 'Iniciante' },
    { title: 'Sem categoria', difficulty: 'Iniciante', categoryId: null },
  ]) {
    const response = await request(app).post('/api/recipes').send(body).expect(201);
    assert.deepEqual([response.body.category_id, response.body.category], [null, null]);
  }
});

test('POST rejects invalid structured content with the offending fields, before saving', async () => {
  const response = await request(createTestApp())
    .post('/api/recipes')
    .send({ ...validRecipeInput, content: { sections: [{ name: '', steps: [] }] } })
    .expect(400);

  assert.equal(response.body.error.code, 'INVALID_RECIPE_CONTENT');
  assert.deepEqual(
    response.body.error.details.map((issue: { path: string }) => issue.path),
    ['content.sections[0].name', 'content.sections[0].steps'],
  );
});
