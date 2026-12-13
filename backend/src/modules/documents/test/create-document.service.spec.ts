import { NotFoundException } from '@nestjs/common';
import { CreateDocumentService } from '../contexts/create/create-document.service.js';
import { ProjectNotFoundError } from '../errors/project-not-found.error.js';
import {
  asDocumentRepository,
  asProjectOwnership,
  buildDocument,
  createDocumentRepositoryMock,
  createProjectOwnershipMock,
  DocumentRepositoryMock,
  OWNER_ID,
  PROJECT_ID,
  ProjectOwnershipMock,
} from '../../../../test/helpers/document.mocks.js';

describe('CreateDocumentService', () => {
  let repository: DocumentRepositoryMock;
  let ownership: ProjectOwnershipMock;
  let service: CreateDocumentService;
  const dto = { title: 'Overview', content: '# Overview' };

  beforeEach(() => {
    repository = createDocumentRepositoryMock();
    ownership = createProjectOwnershipMock();
    service = new CreateDocumentService(
      asProjectOwnership(ownership),
      asDocumentRepository(repository),
    );
  });

  it('creates the document in the project from the URL', async () => {
    const created = buildDocument();
    repository.create.mockResolvedValue(created);

    await expect(service.execute(PROJECT_ID, OWNER_ID, dto)).resolves.toBe(
      created,
    );
    expect(ownership.isOwnedBy).toHaveBeenCalledWith(PROJECT_ID, OWNER_ID);
    expect(repository.create).toHaveBeenCalledWith({
      projectId: PROJECT_ID,
      ...dto,
    });
  });

  it('throws 404 and writes nothing when the caller does not own the project', async () => {
    ownership.isOwnedBy.mockResolvedValue(false);

    await expect(
      service.execute(PROJECT_ID, OWNER_ID, dto),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('maps a project deleted mid-request (FK violation) to 404', async () => {
    repository.create.mockRejectedValue(new ProjectNotFoundError());

    await expect(
      service.execute(PROJECT_ID, OWNER_ID, dto),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rethrows unexpected errors', async () => {
    const boom = new Error('connection lost');
    repository.create.mockRejectedValue(boom);

    await expect(service.execute(PROJECT_ID, OWNER_ID, dto)).rejects.toBe(boom);
  });
});
