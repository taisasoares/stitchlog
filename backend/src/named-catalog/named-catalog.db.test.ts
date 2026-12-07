import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';

test('a ordem dos catálogos é gravada por conta', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('order');
  let closePool: (() => Promise<void>) | undefined;
  t.after(async () => {
    await closePool?.();
    await drop();
  });

  const { pool } = await import('../db');
  closePool = () => pool.end();
  const { CategoriesRepository } = await import('../categories/categories.repository');
  const { MaterialsRepository } = await import('../materials/materials.repository');
  const { TagsRepository } = await import('../tags/tags.repository');
  const { RecipeImagesRepository } = await import('../recipe-images/recipe-images.repository');

  const createUser = async (email: string) => (await pool.query<{ id: number }>(
    `INSERT INTO users (name, email, password_hash) VALUES ('Conta', $1, $2) RETURNING id`,
    [email, `$2b$12$${'a'.repeat(53)}`],
  )).rows[0].id;
  const user = await createUser('ordem@example.com');
  const other = await createUser('outra@example.com');

  for (const repository of [new CategoriesRepository(), new TagsRepository(), new MaterialsRepository()]) {
    const names = async (userId: number) => (await repository.findAll(userId)).map(({ name }) => name);
    const zebra = await repository.create(user, { name: 'Zebra' });
    const abelha = await repository.create(user, { name: 'Abelha' });
    const alheio = await repository.create(other, { name: 'Alheio' });
    assert.deepEqual(await names(user), ['Zebra', 'Abelha']);

    assert.equal(await repository.reorder(user, [abelha.id, zebra.id]), true);
    assert.deepEqual(await names(user), ['Abelha', 'Zebra']);

    for (const ids of [[zebra.id], [zebra.id, alheio.id], [zebra.id, abelha.id, alheio.id]]) {
      assert.equal(await repository.reorder(user, ids), false);
    }
    assert.deepEqual(await names(user), ['Abelha', 'Zebra']);
    assert.deepEqual(await names(other), ['Alheio']);

    await repository.update(abelha.id, user, { name: 'Zzz' });
    await repository.create(user, { name: 'Meio' });
    assert.deepEqual(await names(user), ['Zzz', 'Zebra', 'Meio']);
  }

  const { rows: [recipe] } = await pool.query<{ id: number }>(
    `INSERT INTO recipes (title, difficulty, user_id) VALUES ('Capa', 'Iniciante', $1) RETURNING id`,
    [user],
  );
  const tags = new TagsRepository();
  const own = await tags.findAll(user);
  for (const { id } of own) await tags.attachToRecipe(user, recipe.id, id);
  assert.deepEqual(
    (await tags.findByRecipeId(recipe.id, user)).map(({ name }) => name),
    ['Zzz', 'Zebra', 'Meio'],
  );

  const images = new RecipeImagesRepository();
  await images.save({
    recipeId: recipe.id, filename: 'capa.png', mimeType: 'image/png',
  });
  assert.equal(await images.delete(recipe.id), 'capa.png');
  assert.equal(await images.findByRecipeId(recipe.id), null);
  assert.equal(await images.delete(recipe.id), null);
});
