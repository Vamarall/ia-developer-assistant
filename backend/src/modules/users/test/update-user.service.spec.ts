import { ConflictException, NotFoundException } from '@nestjs/common';
import { UpdateUserService } from '../contexts/update/update-user.service.js';
import { DuplicateUserEmailError } from '../errors/duplicate-user-email.error.js';
import {
  asUserRepository,
  buildUser,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('UpdateUserService', () => {
  let repository: UserRepositoryMock;
  let service: UpdateUserService;
  const user = buildUser();

  beforeEach(() => {
    repository = createUserRepositoryMock();
    service = new UpdateUserService(asUserRepository(repository));
    repository.findById.mockResolvedValue(user);
  });

  it('updates only the fields that were sent', async () => {
    const updated = buildUser({ name: 'Grace Hopper' });
    repository.update.mockResolvedValue(updated);

    await expect(
      service.execute(user.id, { name: 'Grace Hopper' }),
    ).resolves.toBe(updated);
    expect(repository.update).toHaveBeenCalledWith(user.id, {
      name: 'Grace Hopper',
    });
    expect(repository.findByEmail).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the user does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      service.execute(user.id, { name: 'X Y' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('throws ConflictException when another user owns the e-mail', async () => {
    repository.findByEmail.mockResolvedValue(
      buildUser({
        id: '00000000-0000-4000-8000-000000000000',
        email: 'grace@example.com',
      }),
    );

    await expect(
      service.execute(user.id, { email: 'grace@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('does not treat the user own e-mail as a conflict', async () => {
    repository.update.mockResolvedValue(user);

    await expect(service.execute(user.id, { email: user.email })).resolves.toBe(
      user,
    );
    expect(repository.findByEmail).not.toHaveBeenCalled();
  });

  it('throws ConflictException when the unique constraint fails (race condition)', async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.update.mockRejectedValue(new DuplicateUserEmailError());

    await expect(
      service.execute(user.id, { email: 'grace@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('throws NotFoundException when the user is deleted before the update', async () => {
    repository.update.mockResolvedValue(null);

    await expect(
      service.execute(user.id, { name: 'X Y' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
