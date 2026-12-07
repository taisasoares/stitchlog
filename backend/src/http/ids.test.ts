import assert from 'node:assert/strict';
import test from 'node:test';
import { parseId, toId } from './ids';

test('um id vai de 1 ao maior INTEGER do PostgreSQL, sem outras escritas', () => {
  assert.equal(toId('1'), 1);
  assert.equal(toId('2147483647'), 2147483647);
  for (const value of ['0', '01', '-1', '1.5', '1e3', ' 1', 'abc', '2147483648', '', 7, undefined]) {
    assert.equal(toId(value), null, String(value));
  }
});

test('o erro de id inválido é o do recurso', () => {
  assert.throws(
    () => parseId('2147483648', 'user'),
    { statusCode: 400, code: 'INVALID_USER_ID', message: 'ID de usuário inválido.' },
  );
});
