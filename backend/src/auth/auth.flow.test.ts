import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { errorHandler } from '../errors/errorHandler';
import { User } from '../users/users.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginAttemptLimiter } from './login-attempts';
import { createRequireAuth } from './requireAuth';

const JWT_SECRET = 'authentication-flow-test-secret';
const PASSWORD = 'stitchlog123';
const PASSWORD_HASH = '$2b$12$fAU8yq8CdsHNizj63CeJUO.acoR3o6XZ5TMA9eIrBYw25LqxSydom';

function createUser(): User {
  return new User(
    1,
    'Taisa',
    'taisa@example.com',
    PASSWORD_HASH,
    new Date('2026-01-01T00:00:00.000Z'),
  );
}

function createTestApp(limiter?: LoginAttemptLimiter) {
  const user = createUser();
  const service = new AuthService(
    {
      findByEmail: async (email) => email === user.getEmail() ? user : null,
    },
    { jwtSecret: JWT_SECRET, jwtExpiresIn: '1h' },
  );
  const controller = new AuthController(service, limiter);
  const app = express();

  app.use(express.json());
  app.post('/api/login', controller.login);
  app.get('/api/private', createRequireAuth(JWT_SECRET), (req, res) => {
    res.json({ userId: req.auth?.userId });
  });
  app.use(errorHandler);

  return app;
}

test('valid login returns a JWT that grants access to a private route', async () => {
  const app = createTestApp();
  const loginResponse = await request(app)
    .post('/api/login')
    .send({ email: 'taisa@example.com', password: PASSWORD })
    .expect(200);

  const privateResponse = await request(app)
    .get('/api/private')
    .set('Authorization', `Bearer ${loginResponse.body.token}`)
    .expect(200);

  assert.deepEqual(privateResponse.body, { userId: 1 });
});

const login = (app: express.Express, password: string, email = 'taisa@example.com') =>
  request(app).post('/api/login').send({ email, password });

test('blocks login for 15 minutes after three wrong passwords, even with the right one', async () => {
  let now = 0;
  const app = createTestApp(new LoginAttemptLimiter(() => now));

  for (let attempt = 0; attempt < 3; attempt += 1) await login(app, 'errada123').expect(401);

  const blocked = await login(app, PASSWORD).expect(429);
  assert.equal(blocked.body.error.code, 'TOO_MANY_LOGIN_ATTEMPTS');
  assert.equal(blocked.headers['retry-after'], String(15 * 60));
  assert.deepEqual(blocked.body.error.details, { retryAfterSeconds: 15 * 60 });

  now = 14 * 60_000;
  await login(app, PASSWORD).expect(429);

  now = 15 * 60_000 + 1;
  await login(app, PASSWORD).expect(200);
});

test('a successful login resets the failure count', async () => {
  const app = createTestApp(new LoginAttemptLimiter(() => 0));

  await login(app, 'errada123').expect(401);
  await login(app, 'errada123').expect(401);
  await login(app, PASSWORD).expect(200);
  await login(app, 'errada123').expect(401);
  await login(app, 'errada123').expect(401);
  await login(app, PASSWORD).expect(200);
});

test('failures of one e-mail do not block another and the e-mail is case-insensitive', async () => {
  const app = createTestApp(new LoginAttemptLimiter(() => 0));

  await login(app, 'errada123', 'Taisa@Example.com').expect(401);
  await login(app, 'errada123', ' taisa@example.com ').expect(401);
  await login(app, 'errada123', 'TAISA@example.com').expect(401);
  await login(app, PASSWORD).expect(429);
  await login(app, PASSWORD, 'outra@example.com').expect(401);
});

test('malformed login bodies are not counted as failures', async () => {
  const app = createTestApp(new LoginAttemptLimiter(() => 0));

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await request(app).post('/api/login').send({ email: 'taisa@example.com' }).expect(400);
  }
  await login(app, PASSWORD).expect(200);
});
