import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UpdateProjectService } from '../contexts/update/update-project.service.js';
import {
  asProjectRepository,
  buildProject,
  createProjectRepositoryMock,
  OWNER_ID,
  ProjectRepositoryMock,
} from '../../../../test/helpers/project.mocks.js';

describe('UpdateProjectService', () => {
  let repository: ProjectRepositoryMock;
  let service: UpdateProjectService;
  const id = buildProject().id;

  beforeEach(() => {
    repository = createProjectRepositoryMock();
    service = new UpdateProjectService(asProjectRepository(repository));
  });

  it('updates only the fields sent, scoped by owner', async () => {
    const updated = buildProject({ name: 'New' });
    repository.updateForOwner.mockResolvedValue(updated);

    await expect(service.execute(id, OWNER_ID, { name: 'New' })).resolves.toBe(
      updated,
    );
    expect(repository.updateForOwner).toHaveBeenCalledWith(id, OWNER_ID, {
      name: 'New',
    });
  });

  it('passes null through to clear description and context', async () => {
    repository.updateForOwner.mockResolvedValue(buildProject());

    await service.execute(id, OWNER_ID, { description: null, context: null });

    expect(repository.updateForOwner).toHaveBeenCalledWith(id, OWNER_ID, {
      description: null,
      context: null,
    });
  });

  it('rejects an empty payload without touching the database', async () => {
    await expect(service.execute(id, OWNER_ID, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.updateForOwner).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when missing or owned by someone else', async () => {
    repository.updateForOwner.mockResolvedValue(null);

    await expect(
      service.execute(id, OWNER_ID, { name: 'New' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
