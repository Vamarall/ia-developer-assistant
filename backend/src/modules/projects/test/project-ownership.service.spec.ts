import { ProjectOwnershipService } from '../public/project-ownership.service.js';
import {
  asProjectRepository,
  createProjectRepositoryMock,
  OWNER_ID,
  ProjectRepositoryMock,
} from '../../../../test/helpers/project.mocks.js';

describe('ProjectOwnershipService', () => {
  let repository: ProjectRepositoryMock;
  let service: ProjectOwnershipService;
  const projectId = '0b8f3a52-3c1d-4e7a-9f10-2a3b4c5d6e7f';

  beforeEach(() => {
    repository = createProjectRepositoryMock();
    service = new ProjectOwnershipService(asProjectRepository(repository));
  });

  it.each([true, false])(
    'returns %s from the owner-scoped existence check',
    async (exists) => {
      repository.existsForOwner.mockResolvedValue(exists);

      await expect(service.isOwnedBy(projectId, OWNER_ID)).resolves.toBe(
        exists,
      );
      expect(repository.existsForOwner).toHaveBeenCalledWith(
        projectId,
        OWNER_ID,
      );
    },
  );
});
