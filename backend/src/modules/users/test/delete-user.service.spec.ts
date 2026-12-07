import { NotFoundException } from '@nestjs/common';
import { DeleteUserService } from '../contexts/delete/delete-user.service.js';
import {
  asUserRepository,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('DeleteUserService', () => {
  let repository: UserRepositoryMock;
  let service: DeleteUserService;

  beforeEach(() => {
    repository = createUserRepositoryMock();
    service = new DeleteUserService(asUserRepository(repository));
  });

  it('deletes the user', async () => {
    repository.delete.mockResolvedValue(true);

    await expect(service.execute('some-id')).resolves.toBeUndefined();
    expect(repository.delete).toHaveBeenCalledWith('some-id');
  });

  it('throws NotFoundException when the user does not exist', async () => {
    repository.delete.mockResolvedValue(false);

    await expect(service.execute('some-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
