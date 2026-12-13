import { ListProjectsService } from '../contexts/list/list-projects.service.js';
import {
  asProjectRepository,
  buildProject,
  createProjectRepositoryMock,
  OWNER_ID,
  ProjectRepositoryMock,
} from '../../../../test/helpers/project.mocks.js';

describe('ListProjectsService', () => {
  let repository: ProjectRepositoryMock;
  let service: ListProjectsService;

  beforeEach(() => {
    repository = createProjectRepositoryMock();
    service = new ListProjectsService(asProjectRepository(repository));
  });

  it('scopes by owner, translates page/limit and returns metadata', async () => {
    const projects = [buildProject()];
    repository.findAllByOwner.mockResolvedValue({ projects, total: 45 });

    const result = await service.execute(OWNER_ID, { page: 3, limit: 20 });

    expect(repository.findAllByOwner).toHaveBeenCalledWith({
      ownerId: OWNER_ID,
      skip: 40,
      take: 20,
    });
    expect(result).toEqual({
      data: projects,
      meta: { page: 3, limit: 20, total: 45, totalPages: 3 },
    });
  });

  it('returns zero pages when the owner has no projects', async () => {
    repository.findAllByOwner.mockResolvedValue({ projects: [], total: 0 });

    const result = await service.execute(OWNER_ID, { page: 1, limit: 20 });

    expect(result.meta.totalPages).toBe(0);
  });
});
