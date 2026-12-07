import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';

async function loadApp() {
  process.env.DATABASE_URL ??= 'postgresql://unused:unused@127.0.0.1:1/unused';
  process.env.JWT_SECRET ??= 'test-only-secret';
  const { createApp } = await import('./create-app');
  return createApp();
}

test('responses do not advertise the framework and disable content sniffing', async () => {
  const response = await request(await loadApp()).get('/api/nao-existe').expect(404);
  assert.equal(response.headers['x-powered-by'], undefined);
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
});

test('client mistakes found by Express keep their 4xx status and are not logged', async (t) => {
  const app = await loadApp();
  const log = t.mock.method(console, 'error', () => {});

  const badUrl = await request(app).get('/api/recipes/%E0%A4%A').expect(400);
  assert.equal(badUrl.body.error.code, 'INVALID_REQUEST');

  const charset = await request(app)
    .post('/api/login')
    .set('Content-Type', 'application/json; charset=latin9')
    .send('{}')
    .expect(415);
  assert.equal(charset.body.error.code, 'INVALID_REQUEST');

  await request(app).get('/api/recipes').expect(401);
  assert.equal(log.mock.callCount(), 0);
});
