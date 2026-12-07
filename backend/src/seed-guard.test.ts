import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSeedAllowed } from './seed-guard';

const url = (host: string) => `postgresql://usuario:senha@${host}:5432/stitchlog`;

test('the seed runs only against a local database outside production', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.doesNotThrow(() => assertSeedAllowed({ DATABASE_URL: url(host) }), host);
  }
  assert.doesNotThrow(() => assertSeedAllowed({
    DATABASE_URL: 'postgresql:///stitchlog?host=/var/run/postgresql',
  }));

  assert.throws(() => assertSeedAllowed({ DATABASE_URL: url('db.example.com') }), /ALLOW_SEED/);
  assert.throws(() => assertSeedAllowed({
    DATABASE_URL: `${url('localhost')}?host=db.example.com`,
  }), /ALLOW_SEED/);
  assert.throws(() => assertSeedAllowed({
    DATABASE_URL: url('localhost'), NODE_ENV: 'production',
  }), /ALLOW_SEED/);
  assert.throws(() => assertSeedAllowed({}), /DATABASE_URL/);

  assert.doesNotThrow(() => assertSeedAllowed({
    DATABASE_URL: url('db.example.com'), ALLOW_SEED: 'true',
  }));
});
