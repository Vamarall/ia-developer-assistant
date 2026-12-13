import { NotFoundException } from '@nestjs/common';
import { GetDocumentService } from '../contexts/get/get-document.service.js';
import {
  asDocumentRepository,
  asProjectOwnership,
  buildDocument,
  createDocumentRepositoryMock,
  createProjectOwnershipMock,
  DOCUMENT_ID,
  DocumentRepositoryMock,
  OWNER_ID,
  PROJECT_ID,
  ProjectOwnershipMock,
} from '../../../../test/helpers/document.mocks.js';

describe('GetDocumentService', () => {
  let repository: DocumentRepositoryMock;
  let ownership: ProjectOwnershipMock;
  let service: GetDocumentService;

  beforeEach(() => {
    repository = createDocumentRepositoryMock();
    ownership = createProjectOwnershipMock();
    service = new GetDocumentService(
      asProjectOwnership(ownership),
      asDocumentRepository(repository),
    );
  });

  it('returns the document, scoped by project', async () => {
    const document = buildDocument();
    repository.findByIdInProject.mockResolvedValue(document);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID),
    ).resolves.toBe(document);
    expect(repository.findByIdInProject).toHaveBeenCalledWith(
      DOCUMENT_ID,
      PROJECT_ID,
    );
  });

  it('throws "Project not found." without reading documents when not the owner', async () => {
    ownership.isOwnedBy.mockResolvedValue(false);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID),
    ).rejects.toThrow(new NotFoundException('Project not found.'));
    expect(repository.findByIdInProject).not.toHaveBeenCalled();
  });

  it('throws "Document not found." when missing or in another project', async () => {
    repository.findByIdInProject.mockResolvedValue(null);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID),
    ).rejects.toThrow(new NotFoundException('Document not found.'));
  });
});
