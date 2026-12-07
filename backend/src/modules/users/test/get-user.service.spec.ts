import { NotFoundException } from '@nestjs/common';
import { GetUserService } from '../contexts/get/get-user.service.js';
import {
  asUserRepository,
  buildUser,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('GetUserService', () => {
  let repository: UserRepositoryMock;
  let service: GetUserService;

  beforeEach(() => {
    repository = createUserRepositoryMock();
    service = new GetUserService(asUserRepository(repository));
  });

  it('returns the user', async () => {
    const user = buildUser();
    repository.findById.mockResolvedValue(user);

    await expect(service.execute(user.id)).resolves.toBe(user);
    expect(repository.findById).toHaveBeenCalledWith(user.id);
  });

  it('throws NotFoundException when the user does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.execute('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
