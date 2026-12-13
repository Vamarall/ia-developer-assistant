import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UpdateDocumentService } from '../contexts/update/update-document.service.js';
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

describe('UpdateDocumentService', () => {
  let repository: DocumentRepositoryMock;
  let ownership: ProjectOwnershipMock;
  let service: UpdateDocumentService;

  beforeEach(() => {
    repository = createDocumentRepositoryMock();
    ownership = createProjectOwnershipMock();
    service = new UpdateDocumentService(
      asProjectOwnership(ownership),
      asDocumentRepository(repository),
    );
  });

  it('updates only the fields sent, scoped by project', async () => {
    const updated = buildDocument({ title: 'New' });
    repository.updateInProject.mockResolvedValue(updated);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID, { title: 'New' }),
    ).resolves.toBe(updated);
    expect(repository.updateInProject).toHaveBeenCalledWith(
      DOCUMENT_ID,
      PROJECT_ID,
      { title: 'New' },
    );
  });

  it('never forwards fields outside the allow-list', async () => {
    repository.updateInProject.mockResolvedValue(buildDocument());
    // Simulates a DTO that somehow carried projectId past validation.
    const dto = { content: 'Body', projectId: 'other' } as never;

    await service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID, dto);

    expect(repository.updateInProject).toHaveBeenCalledWith(
      DOCUMENT_ID,
      PROJECT_ID,
      { content: 'Body' },
    );
  });

  it('rejects an empty payload without touching the database', async () => {
    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(ownership.isOwnedBy).not.toHaveBeenCalled();
    expect(repository.updateInProject).not.toHaveBeenCalled();
  });

  it('throws 404 without writing when the caller does not own the project', async () => {
    ownership.isOwnedBy.mockResolvedValue(false);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID, { title: 'New' }),
    ).rejects.toThrow(new NotFoundException('Project not found.'));
    expect(repository.updateInProject).not.toHaveBeenCalled();
  });

  it('throws 404 when the document is missing or in another project', async () => {
    repository.updateInProject.mockResolvedValue(null);

    await expect(
      service.execute(DOCUMENT_ID, PROJECT_ID, OWNER_ID, { title: 'New' }),
    ).rejects.toThrow(new NotFoundException('Document not found.'));
  });
});
