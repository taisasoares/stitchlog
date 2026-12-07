import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../errors/AppError';
import { User } from './users.entity';
import { CreateUserData, UpdateUserData } from './users.repository';
import { UsersService } from './users.service';

type RepositoryStub = ConstructorParameters<typeof UsersService>[0];

function makeUser(id: number, email = `user${id}@example.com`): User {
  return new User(id, `User ${id}`, email, 'stored-hash', new Date('2026-01-01'));
}

function stubRepository(overrides: Partial<RepositoryStub> = {}): RepositoryStub {
  return {
    findById: async () => null,
    findByEmail: async () => null,
    create: async () => { throw new Error('Unexpected create'); },
    update: async () => { throw new Error('Unexpected update'); },
    delete: async () => false,
    ...overrides,
  };
}

const storage = (overrides = {}) => ({
  write: async () => 'new.png',
  read: async () => Buffer.alloc(0),
  delete: async () => {},
  ...overrides,
});
const noImages = { findFilenamesByUserId: async () => [] };
const passwordIs = (expected: string) => async (password: string) => password === expected;

function hasCode(code: string): (error: unknown) => boolean {
  return (error) => error instanceof AppError && error.code === code;
}

test('creates a user with normalized data', async () => {
  let createdData: CreateUserData | undefined;
  const repository = stubRepository({
    create: async (data) => {
      createdData = data;
      return makeUser(1, data.email);
    },
  });
  const service = new UsersService(repository, async () => 'new-hash');

  const result = await service.createUser({
    name: ' New User ',
    email: ' NEW@EXAMPLE.COM ',
    password: 'new-password',
  });

  assert.deepEqual(createdData, {
    name: 'New User',
    email: 'new@example.com',
    passwordHash: 'new-hash',
  });
  assert.equal(result.email, 'new@example.com');
});

test('rejects duplicate emails', async () => {
  const repository = stubRepository({
    findByEmail: async () => makeUser(1, 'taken@example.com'),
  });
  const service = new UsersService(repository);

  await assert.rejects(
    service.createUser({ name: 'Other', email: 'TAKEN@EXAMPLE.COM', password: 'password-123' }),
    hasCode('EMAIL_ALREADY_EXISTS'),
  );
});

test('returns 404 for a missing user', async () => {
  const service = new UsersService(stubRepository());

  await assert.rejects(service.getUserById(999, 999), hasCode('USER_NOT_FOUND'));
});

test('hides other accounts from reads, updates and deletion', async () => {
  const repository = stubRepository({ findById: async () => makeUser(2) });
  const service = new UsersService(repository);

  await assert.rejects(service.getUserById(2, 1), hasCode('USER_NOT_FOUND'));
  await assert.rejects(
    service.updateUser(2, 1, { name: 'Changed', email: 'user2@example.com' }),
    hasCode('USER_NOT_FOUND'),
  );
  await assert.rejects(service.deleteUser(2, 1), hasCode('USER_NOT_FOUND'));
});

test('deleting an account removes its image files after the records', async () => {
  const log: string[] = [];
  const service = new UsersService(
    stubRepository({
      findById: async () => makeUser(1),
      delete: async () => { log.push('delete user'); return true; },
    }),
    async () => 'hash',
    { findFilenamesByUserId: async () => { log.push('list files'); return ['a.png', 'b.png']; } },
    storage({ delete: async (filename: string) => { log.push(`remove ${filename}`); } }),
    passwordIs('current-password'),
  );

  await service.deleteUser(1, 1, 'current-password');

  assert.deepEqual(log, ['list files', 'delete user', 'remove a.png', 'remove b.png']);
});

test('updates the owner with a hashed password', async () => {
  let updatedData: UpdateUserData | undefined;
  const repository = stubRepository({
    findById: async () => makeUser(1),
    update: async (id, data) => {
      updatedData = data;
      return makeUser(id, data.email);
    },
  });
  const service = new UsersService(
    repository, async () => 'updated-hash', noImages, storage(), passwordIs('current-password'),
  );

  const result = await service.updateUser(1, 1, {
    name: ' Updated ',
    email: ' UPDATED@EXAMPLE.COM ',
    password: 'updated-password',
    currentPassword: 'current-password',
  });

  assert.deepEqual(updatedData, {
    name: 'Updated',
    email: 'updated@example.com',
    passwordHash: 'updated-hash',
  });
  assert.equal(result.email, 'updated@example.com');
});

test('changing e-mail or password and deleting require the current password', async () => {
  const repository = stubRepository({
    findById: async () => makeUser(1),
    update: async (id, data) => makeUser(id, data.email),
  });
  const service = new UsersService(
    repository, async () => 'hash', noImages, storage(), passwordIs('right'),
  );
  const same = { name: 'Renamed', email: 'USER1@example.com' };

  await service.updateUser(1, 1, same);
  for (const attempt of [
    service.updateUser(1, 1, { ...same, email: 'other@example.com' }),
    service.updateUser(1, 1, { ...same, password: 'new-password', currentPassword: 'wrong' }),
    service.deleteUser(1, 1),
    service.deleteUser(1, 1, 'wrong'),
  ]) {
    await assert.rejects(attempt, (error: unknown) => error instanceof AppError
      && error.code === 'CURRENT_PASSWORD_INVALID' && error.statusCode === 403);
  }
});
