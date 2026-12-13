import { UnauthorizedException } from '@nestjs/common';
import { CreateProjectService } from '../contexts/create/create-project.service.js';
import { OwnerNotFoundError } from '../errors/owner-not-found.error.js';
import {
  asProjectRepository,
  buildProject,
  createProjectRepositoryMock,
  OWNER_ID,
  ProjectRepositoryMock,
} from '../../../../test/helpers/project.mocks.js';

describe('CreateProjectService', () => {
  let repository: ProjectRepositoryMock;
  let service: CreateProjectService;

  beforeEach(() => {
    repository = createProjectRepositoryMock();
    service = new CreateProjectService(asProjectRepository(repository));
  });

  it('creates the project for the authenticated owner', async () => {
    const project = buildProject();
    repository.create.mockResolvedValue(project);

    await expect(
      service.execute(OWNER_ID, { name: 'Billing service', context: 'ctx' }),
    ).resolves.toBe(project);
    expect(repository.create).toHaveBeenCalledWith({
      ownerId: OWNER_ID,
      name: 'Billing service',
      description: null,
      context: 'ctx',
    });
  });

  it('throws UnauthorizedException when the owner no longer exists', async () => {
    repository.create.mockRejectedValue(new OwnerNotFoundError());

    await expect(
      service.execute(OWNER_ID, { name: 'API' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rethrows unexpected errors', async () => {
    const error = new Error('boom');
    repository.create.mockRejectedValue(error);

    await expect(service.execute(OWNER_ID, { name: 'API' })).rejects.toBe(
      error,
    );
  });
});
