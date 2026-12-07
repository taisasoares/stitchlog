import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';
import { RECIPE_SORTS, RecipeSort } from './recipes.constants';

test('cada ordem da biblioteca, com empate pela mais recente', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('sort');
  let closePool: (() => Promise<void>) | undefined;
  t.after(async () => {
    await closePool?.();
    await drop();
  });

  const { pool } = await import('../db');
  closePool = () => pool.end();
  const { RecipesRepository } = await import('./recipes.repository');

  const { rows: [user] } = await pool.query<{ id: number }>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Conta', 'ordem@example.com', $1) RETURNING id`,
    [`$2b$12$${'a'.repeat(53)}`],
  );
  const recipes = [
    ['bolsa', 'Avançado'], ['Cachecol', 'Iniciante'], ['Amigurumi', 'Intermediário'], ['Dedal', 'Iniciante'],
  ];
  for (const [index, [title, difficulty]] of recipes.entries()) {
    await pool.query(
      `INSERT INTO recipes (title, difficulty, user_id, created_at) VALUES ($1, $2, $3, $4)`,
      [title, difficulty, user.id, new Date(Date.UTC(2026, 0, index + 1))],
    );
  }

  const repository = new RecipesRepository();
  const list = async (sort?: RecipeSort) => (await repository.findAll(user.id, { sort })).items
    .map((recipe) => recipe.title);

  assert.deepEqual(await list(), ['Dedal', 'Amigurumi', 'Cachecol', 'bolsa']);
  assert.deepEqual(await list('recent'), await list());
  assert.deepEqual(await list('oldest'), ['bolsa', 'Cachecol', 'Amigurumi', 'Dedal']);
  assert.deepEqual(await list('title_asc'), ['Amigurumi', 'bolsa', 'Cachecol', 'Dedal']);
  assert.deepEqual(await list('title_desc'), ['Dedal', 'Cachecol', 'bolsa', 'Amigurumi']);
  assert.deepEqual(await list('difficulty_asc'), ['Dedal', 'Cachecol', 'Amigurumi', 'bolsa']);
  assert.deepEqual(await list('difficulty_desc'), ['bolsa', 'Amigurumi', 'Dedal', 'Cachecol']);

  for (const sort of RECIPE_SORTS) {
    const pages = await Promise.all([0, 3].map((offset) => (
      repository.findAll(user.id, { sort }, { limit: 3, offset })
    )));
    assert.deepEqual(pages.flatMap((page) => page.items.map(({ title }) => title)), await list(sort), sort);
    assert.deepEqual(pages.map(({ total }) => total), [4, 4]);
  }
  assert.deepEqual(await repository.findAll(user.id, {}, { limit: 3, offset: 9 }), { items: [], total: 4 });

  for (const [index, title] of ['Amigurumi', 'bolsa'].entries()) {
    await pool.query(
      `INSERT INTO favorites (user_id, recipe_id, created_at)
       SELECT $1, id, $3 FROM recipes WHERE title = $2`,
      [user.id, title, new Date(Date.UTC(2026, 1, index + 1))],
    );
  }
  const favorites = async (sort?: RecipeSort) => (
    await repository.findAll(user.id, { favorites: true, sort })
  ).items.map((recipe) => recipe.title);
  assert.deepEqual(await favorites(), ['bolsa', 'Amigurumi']);
  assert.deepEqual(await favorites('title_asc'), ['Amigurumi', 'bolsa']);
});
