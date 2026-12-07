import assert from 'node:assert/strict';
import test from 'node:test';
import request, { Response } from 'supertest';
import * as fixtures from '../recipe-content/content.fixtures';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';

const TABLES = [
  'recipes', 'recipe_tags', 'recipe_materials', 'recipe_versions', 'recipe_sections',
  'section_steps', 'row_instructions', 'glossary_entries',
];

test('salvamento atômico da receita com tags, materiais e conteúdo', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('recipes');
  process.env.JWT_SECRET = 'segredo-somente-do-teste';
  const { createApp } = await import('../create-app');
  const { pool } = await import('../db');
  t.after(async () => {
    await pool.end();
    await drop();
  });
  t.mock.method(console, 'error', () => {});
  const app = createApp();

  const credentials = { email: 'ana@example.com', password: 'senha-de-teste' };
  await request(app).post('/api/users').send({ name: 'Ana', ...credentials }).expect(201);
  const { token } = (await request(app).post('/api/login').send(credentials).expect(200)).body;

  async function call(
    method: 'get' | 'post' | 'put' | 'delete',
    url: string,
    status: number,
    body?: object,
  ): Promise<Response> {
    const pending = request(app)[method](`/api${url}`).set('Authorization', `Bearer ${token}`);
    if (body) pending.send(body);
    const response = await pending;
    assert.equal(response.status, status, `${method} ${url}: ${JSON.stringify(response.body)}`);
    return response;
  }
  const create = async (url: string, body: object) => (await call('post', url, 201, body)).body;
  const get = async (url: string) => (await call('get', url, 200)).body;

  const tag = await create('/tags', { name: 'presente' });
  const otherTag = await create('/tags', { name: 'inverno' });
  const yarn = await create('/materials', { name: 'Fio' });
  const hook = await create('/materials', { name: 'Agulha' });

  const dump = async () => JSON.stringify(await Promise.all(TABLES.map(async (table) => (
    (await pool.query(`SELECT * FROM ${table} t ORDER BY t::text`)).rows
  ))));

  const base = { title: 'Pintinho', difficulty: 'Iniciante' };
  const full = {
    ...base,
    tagIds: [tag.id],
    materials: [
      { materialId: yarn.id, quantity: 3, notes: ' amarelo ' },
      { materialId: hook.id },
    ],
    content: fixtures.chick,
  };
  let recipeId = 0;
  const url = () => `/recipes/${recipeId}`;

  await t.test('cria tudo de uma vez e devolve o conteúdo numerado', async () => {
    recipeId = (await create('/recipes', full)).id;

    assert.deepEqual((await get(`${url()}/tags`)).map((item: { id: number }) => item.id), [tag.id]);
    assert.deepEqual(await get(`${url()}/materials`), [
      { id: yarn.id, name: 'Fio', quantity: 3, notes: 'amarelo', position: 1 },
      { id: hook.id, name: 'Agulha', quantity: null, notes: null, position: 2 },
    ]);

    const content = await get(`${url()}/content`);
    assert.equal(typeof content.versionId, 'number');
    assert.deepEqual(
      content.sections.map((section: { name: string; units: number; totalRows: number }) => (
        [section.name, section.units, section.totalRows]
      )),
      [['Corpo', 1, 27], ['Asas', 2, 7], ['Bico', 1, 4], ['Pés', 2, 2], ['Montagem', 1, 0]],
    );
    assert.deepEqual(content.sections[0].steps[6].rows, { first: 7, last: 9 });
  });

  await t.test('devolver o que foi lido não cria versão nova', async () => {
    const content = await get(`${url()}/content`);
    await call('put', url(), 200, {
      ...base, content: { ...content, baseVersionId: content.versionId },
    });
    assert.deepEqual(await get(`${url()}/content`), content);
  });

  await t.test('campos ausentes não são alterados e listas vazias removem', async () => {
    const before = await get(`${url()}/content`);
    await call('put', url(), 200, { ...base, title: 'Só o título' });
    assert.equal((await get(`${url()}/materials`)).length, 2);
    assert.equal((await get(`${url()}/tags`)).length, 1);
    assert.deepEqual(await get(`${url()}/content`), before);

    await call('put', url(), 200, {
      ...base,
      tagIds: [otherTag.id],
      materials: [{ materialId: hook.id, quantity: 1 }, { materialId: yarn.id }],
    });
    assert.deepEqual(
      (await get(`${url()}/materials`)).map((item: { id: number }) => item.id),
      [hook.id, yarn.id],
    );
    assert.deepEqual((await get(`${url()}/tags`))[0].id, otherTag.id);

    await call('put', url(), 200, { ...base, tagIds: [], materials: [] });
    assert.deepEqual(await get(`${url()}/materials`), []);
    assert.deepEqual(await get(`${url()}/tags`), []);
    await call('put', url(), 200, { ...base, tagIds: full.tagIds, materials: full.materials });
  });

  await t.test('uma recusa não grava nada, nem na criação nem na edição', async () => {
    const { versionId } = await get(`${url()}/content`);
    const before = await dump();
    const changed = { ...fixtures.bag, baseVersionId: versionId };
    const invalidContent = { sections: [{ name: 'Corpo', steps: [] }], baseVersionId: versionId };
    const cases: Array<[number, string, object]> = [
      [404, 'TAG_NOT_FOUND', { tagIds: [999999] }],
      [404, 'MATERIAL_NOT_FOUND', { materials: [{ materialId: yarn.id }, { materialId: 999999 }] }],
      [404, 'CATEGORY_NOT_FOUND', { categoryId: 999999 }],
      [400, 'INVALID_RECIPE_DATA', { tagIds: [tag.id, tag.id] }],
      [400, 'INVALID_RECIPE_DATA', { materials: [{ materialId: yarn.id, quantity: 1.5 }] }],
      [400, 'INVALID_RECIPE_CONTENT', { content: invalidContent }],
    ];
    for (const [status, code, override] of cases) {
      const body = { ...full, title: 'Não pode gravar', content: changed, ...override };
      assert.equal((await call('put', url(), status, body)).body.error.code, code);
      const created = { ...body, content: (override as { content?: object }).content ?? fixtures.bag };
      assert.equal((await call('post', '/recipes', status, created)).body.error.code, code);
    }
    assert.equal(await dump(), before);

    const { error } = (await call('put', url(), 400, { ...base, content: invalidContent })).body;
    assert.deepEqual(error.details.map((item: { path: string }) => item.path), [
      'content.sections[0].steps',
    ]);
  });

  await t.test('salvar sobre uma versão antiga responde 409 sem gravar', async () => {
    const loaded = await get(`${url()}/content`);
    const first = { ...fixtures.bag, baseVersionId: loaded.versionId };
    await call('put', url(), 200, { ...base, content: first });
    const before = await dump();

    for (const baseVersionId of [loaded.versionId, null]) {
      const response = await call('put', url(), 409, {
        ...full, title: 'Atrasada', content: { ...fixtures.garment, baseVersionId },
      });
      assert.equal(response.body.error.code, 'RECIPE_CONTENT_CONFLICT');
    }
    const missing = await call('put', url(), 400, { ...base, content: fixtures.garment });
    assert.equal(missing.body.error.details[0].path, 'content.baseVersionId');
    assert.equal(await dump(), before);
  });

  await t.test('duas gravações simultâneas da mesma versão: só uma vence', async () => {
    const { versionId: baseVersionId } = await get(`${url()}/content`);
    const results = await Promise.all([fixtures.garment, fixtures.combined].map((content) => (
      request(app).put(`/api${url()}`).set('Authorization', `Bearer ${token}`)
        .send({ ...base, content: { ...content, baseVersionId } })
    )));
    assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409]);
  });

  await t.test('receita sem conteúdo, lixeira e limites do corpo', async () => {
    const empty = await create('/recipes', base);
    assert.deepEqual(await get(`/recipes/${empty.id}/content`), {
      versionId: null, glossary: [], sections: [],
    });
    await call('put', `/recipes/${empty.id}`, 200, {
      ...base, content: { ...fixtures.combined, baseVersionId: null },
    });

    await call('delete', `/recipes/${empty.id}`, 204);
    await call('get', `/recipes/${empty.id}/content`, 404);

    const notes = (length: number) => ({
      sections: [{
        name: 'Longa',
        steps: Array.from({ length }, () => (
          { kind: 'guidance', text: 'x'.repeat(2000), requiresCompletion: false }
        )),
      }],
    });
    await create('/recipes', { ...base, content: notes(100) });
    const [section] = notes(300).sections;
    const tooLarge = await call('post', '/recipes', 413, {
      ...base, content: { sections: [section, section] },
    });
    assert.equal(tooLarge.body.error.code, 'PAYLOAD_TOO_LARGE');
    await call('post', '/tags', 413, { name: 'x'.repeat(200_000) });

    const invalidJson = await request(app).post('/api/recipes')
      .set('Authorization', `Bearer ${token}`).set('Content-Type', 'application/json')
      .send('{"title":').expect(400);
    assert.equal(invalidJson.body.error.code, 'INVALID_JSON');
  });

  await t.test('o catálogo de pontos é servido pela API', async () => {
    const catalog = await get('/stitch-types');
    assert.equal(catalog.length, 8);
    assert.deepEqual(catalog[2], { id: 3, abbreviation: 'pb', name: 'Ponto baixo' });
  });
});
