import { NotFoundException } from '@nestjs/common';
import { DeleteProjectService } from '../contexts/delete/delete-project.service.js';
import {
  asProjectRepository,
  createProjectRepositoryMock,
  OWNER_ID,
  ProjectRepositoryMock,
} from '../../../../test/helpers/project.mocks.js';

describe('DeleteProjectService', () => {
  let repository: ProjectRepositoryMock;
  let service: DeleteProjectService;

  beforeEach(() => {
    repository = createProjectRepositoryMock();
    service = new DeleteProjectService(asProjectRepository(repository));
  });

  it('deletes the project, scoped by owner', async () => {
    repository.deleteForOwner.mockResolvedValue(true);

    await expect(service.execute('p1', OWNER_ID)).resolves.toBeUndefined();
    expect(repository.deleteForOwner).toHaveBeenCalledWith('p1', OWNER_ID);
  });

  it('throws NotFoundException when nothing was deleted', async () => {
    repository.deleteForOwner.mockResolvedValue(false);

    await expect(service.execute('p1', OWNER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
