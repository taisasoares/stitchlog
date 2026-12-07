import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../errors/AppError';
import { RecipeAccess } from './recipe-access';

const access = new RecipeAccess({
  findAccessById: async (id) => {
    if (id === 1) return { ownerId: 7, deletedAt: null };
    if (id === 2) return { ownerId: 7, deletedAt: new Date('2026-01-01T00:00:00.000Z') };
    return null;
  },
});

const isNotFound = (error: unknown) => error instanceof AppError
  && error.statusCode === 404
  && error.code === 'RECIPE_NOT_FOUND';

test('the owner can read and manage an active recipe', async () => {
  await access.assertCanRead(7, 1);
  await access.assertCanManage(7, 1);
});

test('foreign, trashed and missing recipes are all reported as not found', async () => {
  for (const [userId, recipeId] of [[8, 1], [7, 2], [7, 99]]) {
    await assert.rejects(access.assertCanRead(userId, recipeId), isNotFound);
    await assert.rejects(access.assertCanManage(userId, recipeId), isNotFound);
  }
});
