import { NotFoundException } from '@nestjs/common';
import { GetProjectService } from '../contexts/get/get-project.service.js';
import {
  asProjectRepository,
  buildProject,
  createProjectRepositoryMock,
  OWNER_ID,
  ProjectRepositoryMock,
} from '../../../../test/helpers/project.mocks.js';

describe('GetProjectService', () => {
  let repository: ProjectRepositoryMock;
  let service: GetProjectService;

  beforeEach(() => {
    repository = createProjectRepositoryMock();
    service = new GetProjectService(asProjectRepository(repository));
  });

  it('returns the project, looked up by id and owner', async () => {
    const project = buildProject();
    repository.findByIdForOwner.mockResolvedValue(project);

    await expect(service.execute(project.id, OWNER_ID)).resolves.toBe(project);
    expect(repository.findByIdForOwner).toHaveBeenCalledWith(
      project.id,
      OWNER_ID,
    );
  });

  it('throws NotFoundException when missing or owned by someone else', async () => {
    repository.findByIdForOwner.mockResolvedValue(null);

    await expect(service.execute('missing', OWNER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
