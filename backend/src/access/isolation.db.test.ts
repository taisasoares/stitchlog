import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import request, { Response } from 'supertest';
import * as fixtures from '../recipe-content/content.fixtures';
import type { RouteMethod } from '../routes';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);

interface Account {
  id: number;
  token: string;
  categoryId: number;
  tagId: number;
  materialId: number;
  spareMaterialId: number;
  recipeId: number;
  trashedRecipeId: number;
  executionId: number;
  versionId: number;
}

test('uma conta não lê nem altera dados de outra', requiresDatabase, async (t) => {
  const imageDir = await mkdtemp(path.join(tmpdir(), 'stitchlog-isolation-'));
  const drop = await createTempDatabase('isolation');
  let closePool: (() => Promise<void>) | undefined;
  t.after(async () => {
    await closePool?.();
    await drop();
    await rm(imageDir, { recursive: true, force: true });
  });

  process.env.RECIPE_IMAGE_DIR = imageDir;
  process.env.JWT_SECRET = 'segredo-somente-do-teste';
  process.env.JWT_EXPIRES_IN = '1h';

  const { createApp } = await import('../create-app');
  const { listApiRoutes } = await import('../routes');
  const { pool } = await import('../db');
  closePool = () => pool.end();
  t.mock.method(console, 'error', () => {});
  const app = createApp();

  const attempted: Array<{ method: RouteMethod; url: string }> = [];

  async function call(
    token: string | null,
    method: RouteMethod,
    url: string,
    status: number,
    body?: object,
  ): Promise<Response> {
    const pending = request(app)[method](`/api${url}`);
    if (token) pending.set('Authorization', `Bearer ${token}`);
    if (method === 'put' && url.endsWith('/image')) {
      pending.attach('image', PNG, { filename: 'capa.png', contentType: 'image/png' });
    } else if (body) {
      pending.send(body);
    }
    const response = await pending;
    assert.equal(
      response.status,
      status,
      `${method.toUpperCase()} ${url}: ${JSON.stringify(response.body)}`,
    );
    return response;
  }

  async function createAccount(name: string): Promise<Account> {
    const credentials = { email: `${name}@example.com`, password: 'senha-de-teste' };
    const user = (await call(null, 'post', '/users', 201, { name, ...credentials })).body;
    const { token } = (await call(null, 'post', '/login', 200, credentials)).body;
    const create = async (url: string, body: object) => (
      (await call(token, 'post', url, 201, body)).body
    );

    const category = await create('/categories', { name: 'Amigurumi' });
    const tag = await create('/tags', { name: 'presente' });
    const material = await create('/materials', { name: 'Tesoura' });
    const spare = await create('/materials', { name: 'Linha' });
    const recipeInput = { difficulty: 'Iniciante', categoryId: category.id };
    const recipe = await create('/recipes', {
      ...recipeInput, title: `Receita de ${name}`, content: fixtures.elephantExcerpts,
    });
    const trashed = await create('/recipes', { ...recipeInput, title: `Descartada de ${name}` });
    for (const { id } of [recipe, trashed]) {
      await call(token, 'post', `/recipes/${id}/tags/${tag.id}`, 204);
      await create(`/recipes/${id}/materials`, { materialId: material.id, quantity: 2 });
      await call(token, 'put', `/recipes/${id}/image`, 200);
      await call(token, 'post', `/users/${user.id}/favorites/${id}`, 204);
    }
    const execution = await create('/executions', { recipeId: recipe.id });
    await call(token, 'post', `/executions/${execution.id}/actions`, 200, {
      type: 'advance', revision: 0,
    });
    await call(token, 'delete', `/recipes/${trashed.id}`, 204);

    return {
      id: user.id,
      token,
      categoryId: category.id,
      tagId: tag.id,
      materialId: material.id,
      spareMaterialId: spare.id,
      recipeId: recipe.id,
      trashedRecipeId: trashed.id,
      executionId: execution.id,
      versionId: execution.version_id,
    };
  }

  const owner = await createAccount('ana');
  const intruder = await createAccount('bia');

  async function dumpAccount({ id }: Account): Promise<string> {
    const byUser = [
      'categories', 'tags', 'materials', 'recipes', 'recipe_tags', 'recipe_materials',
      'executions', 'favorites',
    ].map((table) => `SELECT * FROM ${table} t WHERE user_id = $1 ORDER BY t::text`);
    const byRecipe = ['recipe_images'].map((table) => (
      `SELECT t.* FROM ${table} t JOIN recipes r ON r.id = t.recipe_id
       WHERE r.user_id = $1 ORDER BY t::text`
    ));
    const results = [];
    for (const query of ['SELECT * FROM users WHERE id = $1', ...byUser, ...byRecipe]) {
      const { rows } = await pool.query(query, [id]);
      assert.ok(rows.length > 0, `o retrato da conta precisa ter dados: ${query}`);
      results.push(rows);
    }
    for (const table of [
      'recipe_sections', 'section_steps', 'row_instructions', 'glossary_entries',
    ]) {
      const { rows } = await pool.query(
        `SELECT t.* FROM ${table} t
         JOIN recipe_versions v ON v.id = t.version_id
         JOIN recipes r ON r.id = v.recipe_id
         WHERE r.user_id = $1 ORDER BY t::text`,
        [id],
      );
      assert.ok(rows.length > 0, `o retrato da conta precisa ter dados: ${table}`);
      results.push(rows);
    }
    const progress = await pool.query(
      `SELECT t.* FROM execution_rows t JOIN executions e ON e.id = t.execution_id
       WHERE e.user_id = $1 ORDER BY t::text`,
      [id],
    );
    assert.ok(progress.rows.length > 0, 'o retrato da conta precisa ter progresso');
    results.push(progress.rows);
    return JSON.stringify(results);
  }

  const before = await dumpAccount(owner);

  async function attack(method: RouteMethod, url: string, status = 404, body?: object) {
    attempted.push({ method, url });
    return call(intruder.token, method, url, status, body);
  }

  const R = owner.recipeId;
  const X = owner.trashedRecipeId;
  const recipeInput = { title: 'Invadida', difficulty: 'Avançado' };

  await t.test('leituras: o dono acessa, a outra conta recebe 404', async () => {
    for (const url of [
      `/users/${owner.id}`,
      `/categories/${owner.categoryId}`,
      `/tags/${owner.tagId}`,
      `/materials/${owner.materialId}`,
      `/recipes/${R}`,
      `/recipes/${R}/tags`,
      `/recipes/${R}/materials`,
      `/recipes/${R}/image`,
      `/recipes/${R}/content`,
      `/executions/${owner.executionId}`,
      `/executions/${owner.executionId}/progress`,
      `/executions/${owner.executionId}/state`,
      `/executions/${owner.executionId}/timeline`,
      `/users/${owner.id}/favorites`,
    ]) {
      await call(owner.token, 'get', url, 200);
      await attack('get', url);
    }
  });

  await t.test('listas e filtros trazem somente dados próprios', async () => {
    const ids = async (url: string) => {
      const { body } = await attack('get', url, 200);
      return (Array.isArray(body) ? body : body.items).map((item: { id: number }) => item.id).sort();
    };
    assert.equal((await attack('get', '/stitch-types', 200)).body.length, 8);
    assert.deepEqual(await ids('/categories'), [intruder.categoryId]);
    assert.deepEqual(await ids('/tags'), [intruder.tagId]);
    assert.deepEqual(
      await ids('/materials'),
      [intruder.materialId, intruder.spareMaterialId].sort(),
    );
    assert.deepEqual(await ids('/recipes'), [intruder.recipeId]);
    assert.deepEqual(await ids('/executions'), [intruder.executionId]);
    assert.deepEqual(await ids('/trash/recipes'), [intruder.trashedRecipeId]);
    assert.deepEqual(await ids(`/users/${intruder.id}/favorites`), [intruder.recipeId]);
    assert.deepEqual(await ids(`/executions?recipeId=${owner.recipeId}`), []);
    for (const filter of [`categoryId=${owner.categoryId}`, `tagId=${owner.tagId}`, 'search=ana']) {
      assert.deepEqual(await ids(`/recipes?${filter}`), [], filter);
    }
  });

  await t.test('alterações e exclusões em dados alheios respondem 404', async () => {
    await attack('put', `/users/${owner.id}`, 404, { name: 'x', email: 'x@example.com' });
    await attack('delete', `/users/${owner.id}`);
    for (const [resource, id] of [
      ['categories', owner.categoryId],
      ['tags', owner.tagId],
      ['materials', owner.spareMaterialId],
    ] as const) {
      await attack('put', `/${resource}/${id}`, 404, { name: 'Invadido' });
      await attack('delete', `/${resource}/${id}`);
    }
    await attack('put', '/categories/order', 409, { ids: [owner.categoryId] });
    await attack('put', '/tags/order', 409, { ids: [owner.tagId] });
    await attack('put', '/materials/order', 409, {
      ids: [owner.materialId, owner.spareMaterialId],
    });
    await attack('put', `/recipes/${R}`, 404, recipeInput);
    await attack('put', `/recipes/${R}`, 404, {
      ...recipeInput, tagIds: [], materials: [], content: { sections: [], baseVersionId: null },
    });
    await attack('delete', `/recipes/${R}`);
    await attack('put', `/recipes/${R}/image`);
    await attack('delete', `/recipes/${R}/image`);
    await attack('post', `/recipes/${R}/tags/${intruder.tagId}`);
    await attack('delete', `/recipes/${R}/tags/${owner.tagId}`);
    await attack('post', `/recipes/${R}/materials`, 404, { materialId: intruder.materialId });
    await attack('put', `/recipes/${R}/materials/${owner.materialId}`, 404, { quantity: 9 });
    await attack('delete', `/recipes/${R}/materials/${owner.materialId}`);
    await attack('post', '/executions', 404, { recipeId: R });
    await attack('post', `/executions/${owner.executionId}/actions`, 404, {
      type: 'advance', revision: 1,
    });
    await attack('delete', `/executions/${owner.executionId}`);
    await attack('post', `/users/${owner.id}/favorites/${intruder.recipeId}`);
    await attack('delete', `/users/${owner.id}/favorites/${R}`);
    await attack('post', `/users/${intruder.id}/favorites/${R}`);
    await attack('delete', `/users/${intruder.id}/favorites/${R}`);
    await attack('post', `/trash/recipes/${X}/restore`);
    await attack('delete', `/trash/recipes/${X}`);
  });

  await t.test('não é possível ligar um item alheio a um dado próprio', async () => {
    const own = intruder.recipeId;
    await attack('post', '/recipes', 404, { ...recipeInput, categoryId: owner.categoryId });
    await attack('put', `/recipes/${own}`, 404, { ...recipeInput, categoryId: owner.categoryId });
    await attack('post', `/recipes/${own}/tags/${owner.tagId}`);
    await attack('delete', `/recipes/${own}/tags/${owner.tagId}`);
    await attack('post', `/recipes/${own}/materials`, 404, { materialId: owner.materialId });
    await attack('put', `/recipes/${own}/materials/${owner.materialId}`, 404, { quantity: 9 });
    await attack('delete', `/recipes/${own}/materials/${owner.materialId}`);
  });

  await t.test('listas enviadas junto da receita não aceitam itens alheios', async () => {
    const recipes = async () => (
      (await pool.query('SELECT COUNT(*)::int AS total FROM recipes')).rows[0].total
    );
    const total = await recipes();
    for (const relations of [
      { tagIds: [intruder.tagId, owner.tagId] },
      { materials: [{ materialId: owner.materialId }] },
    ]) {
      await attack('post', '/recipes', 404, { ...recipeInput, ...relations });
      await attack('put', `/recipes/${intruder.recipeId}`, 404, { ...recipeInput, ...relations });
    }
    assert.equal(await recipes(), total);
  });

  await t.test('um dono informado no corpo da requisição é ignorado', async () => {
    const forged = { userId: owner.id, user_id: owner.id, creatorId: owner.id };
    for (const [url, table, body] of [
      ['/categories', 'categories', { name: 'Forjada' }],
      ['/tags', 'tags', { name: 'forjada' }],
      ['/materials', 'materials', { name: 'Forjado' }],
      ['/recipes', 'recipes', recipeInput],
    ] as const) {
      const created = (await attack('post', url, 201, { ...body, ...forged })).body;
      const { rows } = await pool.query(`SELECT user_id FROM ${table} WHERE id = $1`, [created.id]);
      assert.equal(rows[0].user_id, intruder.id, url);
    }
  });

  await t.test('o banco recusa vínculos entre donos diferentes', async () => {
    const mine = intruder;
    const cases: Array<[string, number[]]> = [
      ['UPDATE recipes SET category_id = $1 WHERE id = $2', [owner.categoryId, mine.recipeId]],
      ['INSERT INTO recipe_tags (user_id, recipe_id, tag_id) VALUES ($1, $2, $3)',
        [mine.id, mine.recipeId, owner.tagId]],
      [`INSERT INTO recipe_materials (user_id, recipe_id, material_id, position)
        VALUES ($1, $2, $3, 99)`, [mine.id, mine.recipeId, owner.materialId]],
      ['INSERT INTO favorites (user_id, recipe_id) VALUES ($1, $2)', [mine.id, R]],
      [`INSERT INTO executions (user_id, recipe_id, version_id, status, progress)
        VALUES ($1, $2, $3, 'in_progress', 0)`, [mine.id, R, owner.versionId]],
      ['UPDATE executions SET version_id = $1 WHERE id = $2',
        [owner.versionId, mine.executionId]],
    ];
    for (const [query, values] of cases) {
      await assert.rejects(pool.query(query, values), { code: '23503' }, query);
    }
  });

  await t.test('operar nos próprios dados não afeta nomes iguais de outra conta', async () => {
    await attack('put', `/categories/${intruder.categoryId}`, 200, { name: 'Bichos' });
    await attack('delete', `/categories/${intruder.categoryId}`, 204);
    await attack('delete', `/tags/${intruder.tagId}`, 204);
    await attack('post', `/trash/recipes/${intruder.trashedRecipeId}/restore`, 204);
    await attack('delete', `/recipes/${intruder.recipeId}`, 204);
    await attack('delete', `/trash/recipes/${intruder.recipeId}`, 204);
    await attack('delete', `/users/${intruder.id}`, 204, { currentPassword: 'senha-de-teste' });
  });

  await t.test('os dados da primeira conta continuam idênticos', async () => {
    assert.equal(await dumpAccount(owner), before);
    for (const id of [R, X]) {
      const { rows } = await pool.query('SELECT 1 FROM recipe_images WHERE recipe_id = $1', [id]);
      assert.equal(rows.length, 1);
    }
    const image = await call(owner.token, 'get', `/recipes/${R}/image`, 200);
    assert.deepEqual(image.body, PNG);
    await call(owner.token, 'post', `/trash/recipes/${X}/restore`, 204);
    await call(owner.token, 'get', `/recipes/${X}/image`, 200);
  });

  await t.test('toda rota privada foi exercitada pela segunda conta', () => {
    const missing = listApiRoutes()
      .filter(({ method, path: route }) => !(method === 'post' && ['/login', '/users'].includes(route)))
      .filter(({ method, path: route }) => {
        const pattern = new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`);
        return !attempted.some((entry) => (
          entry.method === method && pattern.test(entry.url.split('?')[0])
        ));
      })
      .map(({ method, path: route }) => `${method.toUpperCase()} ${route}`);
    assert.deepEqual(missing, [], 'adicione estas rotas ao teste de isolamento');
  });
});
