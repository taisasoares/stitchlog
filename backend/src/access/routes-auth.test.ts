import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { errorHandler } from '../errors/errorHandler';
import { apiRouters, listApiRoutes } from '../routes';

const PUBLIC_ROUTES = ['POST /login', 'POST /users'];
const routes = listApiRoutes();

test('every route except sign-up and login rejects requests without a token', async () => {
  process.env.DATABASE_URL ??= 'postgresql://unused:unused@127.0.0.1:1/unused';
  process.env.JWT_SECRET ??= 'test-only-secret';

  const app = express();
  app.use(express.json());
  for (const router of apiRouters) app.use('/api', router);
  app.use(errorHandler);

  const privateRoutes = routes.filter(
    ({ method, path }) => !PUBLIC_ROUTES.includes(`${method.toUpperCase()} ${path}`),
  );
  assert.equal(routes.length - privateRoutes.length, PUBLIC_ROUTES.length);
  assert.ok(privateRoutes.length > 40, 'as rotas privadas devem ter sido encontradas');

  for (const { method, path } of privateRoutes) {
    const response = await request(app)[method](`/api${path.replace(/:\w+/g, '1')}`);
    assert.equal(response.status, 401, `${method.toUpperCase()} ${path}`);
    assert.equal(response.body.error.code, 'AUTH_TOKEN_REQUIRED');
  }
});

test('the user directory is no longer exposed', () => {
  assert.equal(routes.some(({ method, path }) => method === 'get' && path === '/users'), false);
});
