import { ConflictException } from '@nestjs/common';
import { CreateUserService } from '../contexts/create/create-user.service.js';
import { DuplicateUserEmailError } from '../errors/duplicate-user-email.error.js';
import {
  asUserRepository,
  buildUser,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('CreateUserService', () => {
  let repository: UserRepositoryMock;
  let service: CreateUserService;
  const dto = { name: 'Ada Lovelace', email: 'ada@example.com' };

  beforeEach(() => {
    repository = createUserRepositoryMock();
    service = new CreateUserService(asUserRepository(repository));
  });

  it('creates the user when the e-mail is free', async () => {
    const user = buildUser(dto);
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockResolvedValue(user);

    await expect(service.execute(dto)).resolves.toBe(user);
    expect(repository.create).toHaveBeenCalledWith(dto);
  });

  it('throws ConflictException when the e-mail is already registered', async () => {
    repository.findByEmail.mockResolvedValue(buildUser());

    await expect(service.execute(dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repository.create).not.toHaveBeenCalled();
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
