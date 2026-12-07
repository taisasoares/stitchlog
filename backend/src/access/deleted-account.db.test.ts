import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createTempDatabase, requiresDatabase } from '../testing/temp-database';

test('o token de uma conta excluída é recusado ao gravar', requiresDatabase, async (t) => {
  const drop = await createTempDatabase('deleted_account');
  let closePool: (() => Promise<void>) | undefined;
  t.after(async () => {
    await closePool?.();
    await drop();
  });

  process.env.JWT_SECRET = 'segredo-somente-do-teste';
  process.env.JWT_EXPIRES_IN = '1h';
  const { createApp } = await import('../create-app');
  const { pool } = await import('../db');
  closePool = () => pool.end();
  const app = createApp();

  const account = { name: 'Conta', email: 'conta@example.com', password: 'senha-de-teste' };
  const { body: user } = await request(app).post('/api/users').send(account).expect(201);
  const { body: session } = await request(app).post('/api/login').send(account).expect(200);
  const authorization = `Bearer ${session.token}`;
  await request(app).delete(`/api/users/${user.id}`).set('Authorization', authorization)
    .send({ currentPassword: account.password }).expect(204);

  const writes: Array<[string, object]> = [
    ['/api/categories', { name: 'Nova' }],
    ['/api/tags', { name: 'Nova' }],
    ['/api/materials', { name: 'Novo' }],
    ['/api/recipes', { title: 'Nova', difficulty: 'Iniciante' }],
  ];
  for (const [url, body] of writes) {
    const response = await request(app).post(url).set('Authorization', authorization).send(body);
    assert.equal(response.status, 401, `${url}: ${JSON.stringify(response.body)}`);
    assert.equal(response.body.error.code, 'INVALID_TOKEN');
  }
});
