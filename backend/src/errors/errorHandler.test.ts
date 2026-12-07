import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { errorHandler } from './errorHandler';

test('unexpected errors are logged and answered without internal details', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const app = express();
  app.get('/falha', () => { throw new Error('detalhe interno'); });
  app.use(errorHandler);

  const response = await request(app).get('/falha').expect(500);
  assert.equal(response.body.error.code, 'INTERNAL_SERVER_ERROR');
  assert.doesNotMatch(JSON.stringify(response.body), /detalhe interno/);
  assert.equal(log.mock.callCount(), 1);
});

test('text rejected by the database encoding is a client mistake', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const app = express();
  app.get('/nul', () => { throw Object.assign(new Error('invalid byte sequence'), { code: '22021' }); });
  app.use(errorHandler);

  const response = await request(app).get('/nul').expect(400);
  assert.equal(response.body.error.code, 'INVALID_REQUEST');
  assert.equal(log.mock.callCount(), 0);
});
