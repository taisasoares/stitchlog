import assert from 'node:assert/strict';
import test from 'node:test';
import { withTransaction } from './transaction';

type Source = NonNullable<Parameters<typeof withTransaction>[1]>;

function fakeSource() {
  const log: string[] = [];
  const source = {
    connect: async () => ({
      query: async (sql: string) => { log.push(sql); },
      release: () => { log.push('release'); },
    }),
  } as unknown as Source;
  return { log, source };
}

test('commits and releases when the work succeeds', async () => {
  const { log, source } = fakeSource();
  assert.equal(await withTransaction(async () => 'ok', source), 'ok');
  assert.deepEqual(log, ['BEGIN', 'COMMIT', 'release']);
});

test('rolls back, releases and rethrows when the work fails', async () => {
  const { log, source } = fakeSource();
  await assert.rejects(
    withTransaction(async () => { throw new Error('falhou'); }, source),
    /falhou/,
  );
  assert.deepEqual(log, ['BEGIN', 'ROLLBACK', 'release']);
});
