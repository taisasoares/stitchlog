import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';

test('a busca trata %, _ e \\ como texto comum', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('search');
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
     VALUES ('Conta', 'busca@example.com', $1) RETURNING id`,
    [`$2b$12$${'a'.repeat(53)}`],
  );
  const titles = ['Manta 100% algodão', 'Manta 1000 pontos', 'Bolsa_verão', 'Bolsa de verão', 'Fio \\ duplo'];
  for (const title of titles) {
    await pool.query(
      `INSERT INTO recipes (title, difficulty, user_id) VALUES ($1, 'Iniciante', $2)`,
      [title, user.id],
    );
  }

  const repository = new RecipesRepository();
  const search = async (text: string) => (await repository.findAll(user.id, { search: text })).items
    .map((recipe) => recipe.title)
    .sort();

  assert.deepEqual(await search('100%'), ['Manta 100% algodão']);
  assert.deepEqual(await search('_'), ['Bolsa_verão']);
  assert.deepEqual(await search('\\'), ['Fio \\ duplo']);
  assert.deepEqual(await search('MANTA'), ['Manta 100% algodão', 'Manta 1000 pontos']);
});
