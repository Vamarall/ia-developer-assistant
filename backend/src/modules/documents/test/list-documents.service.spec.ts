import { NotFoundException } from '@nestjs/common';
import { ListDocumentsService } from '../contexts/list/list-documents.service.js';
import {
  asDocumentRepository,
  asProjectOwnership,
  createDocumentRepositoryMock,
  createProjectOwnershipMock,
  DOCUMENT_ID,
  DocumentRepositoryMock,
  OWNER_ID,
  PROJECT_ID,
  ProjectOwnershipMock,
} from '../../../../test/helpers/document.mocks.js';

describe('ListDocumentsService', () => {
  let repository: DocumentRepositoryMock;
  let ownership: ProjectOwnershipMock;
  let service: ListDocumentsService;

  beforeEach(() => {
    repository = createDocumentRepositoryMock();
    ownership = createProjectOwnershipMock();
    service = new ListDocumentsService(
      asProjectOwnership(ownership),
      asDocumentRepository(repository),
    );
  });

  it('scopes by project, translates page/limit and returns metadata', async () => {
    const documents = [
      {
        id: DOCUMENT_ID,
        projectId: PROJECT_ID,
        title: 'Overview',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    repository.findAllByProject.mockResolvedValue({ documents, total: 45 });

    const result = await service.execute(PROJECT_ID, OWNER_ID, {
      page: 3,
      limit: 20,
    });

    expect(repository.findAllByProject).toHaveBeenCalledWith({
      projectId: PROJECT_ID,
      skip: 40,
      take: 20,
    });
    expect(result).toEqual({
      data: documents,
      meta: { page: 3, limit: 20, total: 45, totalPages: 3 },
    });
  });

  it('returns zero pages when the project has no documents', async () => {
    repository.findAllByProject.mockResolvedValue({ documents: [], total: 0 });

    const result = await service.execute(PROJECT_ID, OWNER_ID, {
      page: 1,
      limit: 20,
    });

    expect(result.meta.totalPages).toBe(0);
  });

  it('throws 404 without querying documents when the caller does not own the project', async () => {
    ownership.isOwnedBy.mockResolvedValue(false);

    await expect(
      service.execute(PROJECT_ID, OWNER_ID, { page: 1, limit: 20 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.findAllByProject).not.toHaveBeenCalled();
  });
});
