import { ListUsersService } from '../contexts/list/list-users.service.js';
import {
  asUserRepository,
  buildUser,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('ListUsersService', () => {
  let repository: UserRepositoryMock;
  let service: ListUsersService;

  beforeEach(() => {
    repository = createUserRepositoryMock();
    service = new ListUsersService(asUserRepository(repository));
  });

  it('translates page/limit into skip/take and returns pagination metadata', async () => {
    const users = [buildUser()];
    repository.findAll.mockResolvedValue({ users, total: 25 });

    const result = await service.execute({ page: 3, limit: 10, search: 'ada' });

    expect(repository.findAll).toHaveBeenCalledWith({
      skip: 20,
      take: 10,
      search: 'ada',
    });
    expect(result).toEqual({
      data: users,
      meta: { page: 3, limit: 10, total: 25, totalPages: 3 },
    });
  });

  it('returns zero pages when there are no users', async () => {
    repository.findAll.mockResolvedValue({ users: [], total: 0 });

    const result = await service.execute({ page: 1, limit: 10 });

    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
  });
});
