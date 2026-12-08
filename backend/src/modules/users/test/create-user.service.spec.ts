import { ConflictException } from '@nestjs/common';
import { CreateUserService } from '../contexts/create/create-user.service.js';
import { DuplicateUserEmailError } from '../errors/duplicate-user-email.error.js';
import { PasswordHasher } from '../security/password-hasher.service.js';
import {
  asUserRepository,
  buildUser,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('CreateUserService', () => {
  let repository: UserRepositoryMock;
  let service: CreateUserService;
  let hasher: { hash: ReturnType<typeof vi.fn> };
  const dto = {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'correct-horse',
  };

  beforeEach(() => {
    repository = createUserRepositoryMock();
    hasher = { hash: vi.fn().mockResolvedValue('argon2-hash') };
    service = new CreateUserService(
      asUserRepository(repository),
      hasher as unknown as PasswordHasher,
    );
  });

  it('creates the user with a hashed password when the e-mail is free', async () => {
    const user = buildUser({ name: dto.name, email: dto.email });
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockResolvedValue(user);

    await expect(service.execute(dto)).resolves.toBe(user);
    expect(hasher.hash).toHaveBeenCalledWith('correct-horse');
    expect(repository.create).toHaveBeenCalledWith({
      name: dto.name,
      email: dto.email,
      passwordHash: 'argon2-hash',
    });
  });

  it('throws ConflictException when the e-mail is already registered', async () => {
    repository.findByEmail.mockResolvedValue(buildUser());

    await expect(service.execute(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repository.create).not.toHaveBeenCalled();
    expect(hasher.hash).not.toHaveBeenCalled();
  });

  it('throws ConflictException when the unique constraint fails (race condition)', async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockRejectedValue(new DuplicateUserEmailError());

    await expect(service.execute(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rethrows unexpected errors', async () => {
    const failure = new Error('connection lost');
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockRejectedValue(failure);

    await expect(service.execute(dto)).rejects.toBe(failure);
  });
});
