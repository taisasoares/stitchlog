import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { fakeRecipeAccess } from '../access/recipe-access.fake';
import { errorHandler } from '../errors/errorHandler';
import { Recipe } from '../recipes/recipes.entity';
import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';
import { createFlowApp } from '../testing/flow-app';

const CREATED_AT = new Date('2026-01-01T00:00:00.000Z');
type RepositoryStub = ConstructorParameters<typeof FavoritesService>[0];

function createTestApp() {
  const recipe = new Recipe(
    1, 'Receita A', null, 'Iniciante', 1, 'Amigurumi', CREATED_AT,
  );
  const links = new Set<string>();
  const repository: RepositoryStub = {
    findByUserId: async (userId) => links.has(`${userId}:1`) ? [recipe] : [],
    exists: async (userId, recipeId) => links.has(`${userId}:${recipeId}`),
    create: async (userId, recipeId) => { links.add(`${userId}:${recipeId}`); },
    delete: async (userId, recipeId) => links.delete(`${userId}:${recipeId}`),
  };

  const controller = new FavoritesController(new FavoritesService(
    repository,
    fakeRecipeAccess(new Map([[1, 7], [2, 8]])),
  ));
  const { app, authenticate } = createFlowApp();
  app.get('/api/users/:userId/favorites', authenticate, controller.getUserFavorites);
  app.post('/api/users/:userId/favorites/:recipeId', authenticate, controller.add);
  app.delete('/api/users/:userId/favorites/:recipeId', authenticate, controller.remove);
  app.use(errorHandler);
  return app;
}

test('favorites support listing, uniqueness, ownership and removal', async () => {
  const app = createTestApp();
  const path = '/api/users/7/favorites';

  await request(app).post(`${path}/1`).expect(204);
  await request(app).post(`${path}/1`).expect(409);
  assert.equal((await request(app).get(path).expect(200)).body[0].id, 1);
  await request(app).delete(`${path}/1`).expect(204);
  await request(app).get(path).expect(200, []);
});

test('favorites of another user and foreign recipes answer as not found', async () => {
  const app = createTestApp();

  await request(app).get('/api/users/8/favorites').expect(404);
  await request(app).post('/api/users/8/favorites/1').expect(404);
  await request(app).delete('/api/users/8/favorites/1').expect(404);
  await request(app).post('/api/users/7/favorites/2').expect(404);
  await request(app).delete('/api/users/7/favorites/2').expect(404);
});
