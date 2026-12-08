import type { Mocked } from 'vitest';
import { User } from '../../src/modules/users/entities/user.entity.js';
import { UserRepository } from '../../src/modules/users/repositories/user.repository.js';

export type UserRepositoryMock = Mocked<
  Pick<
    UserRepository,
    | 'create'
    | 'findById'
    | 'findByEmail'
    | 'findCredentialsByEmail'
    | 'findAll'
    | 'update'
    | 'delete'
  >
>;

export function createUserRepositoryMock(): UserRepositoryMock {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEmail: vi.fn(),
    findCredentialsByEmail: vi.fn(),
    findAll: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
}

/** The mock only has the public methods, which is all a service may use. */
export function asUserRepository(mock: UserRepositoryMock): UserRepository {
  return mock as unknown as UserRepository;
}

export function buildUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), {
    id: '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}
