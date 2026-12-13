import { NotFoundException } from '@nestjs/common';
import { DeleteDocumentService } from '../contexts/delete/delete-document.service.js';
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

describe('DeleteDocumentService', () => {
  let repository: DocumentRepositoryMock;
  let ownership: ProjectOwnershipMock;
  let service: DeleteDocumentService;

  beforeEach(() => {
    repository = createDocumentRepositoryMock();
    ownership = createProjectOwnershipMock();
    service = new DeleteDocumentService(
      asProjectOwnership(ownership),
      asDocumentRepository(repository),
    );
  });

  it('deletes the document, scoped by project', async () => {
    repository.deleteInProject.mockResolvedValue(true);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID),
    ).resolves.toBeUndefined();
    expect(repository.deleteInProject).toHaveBeenCalledWith(
      DOCUMENT_ID,
      PROJECT_ID,
    );
  });

  it('throws 404 without deleting when the caller does not own the project', async () => {
    ownership.isOwnedBy.mockResolvedValue(false);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID),
    ).rejects.toThrow(new NotFoundException('Project not found.'));
    expect(repository.deleteInProject).not.toHaveBeenCalled();
  });

  it('throws 404 when nothing was deleted', async () => {
    repository.deleteInProject.mockResolvedValue(false);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID),
    ).rejects.toThrow(new NotFoundException('Document not found.'));
  });
});
