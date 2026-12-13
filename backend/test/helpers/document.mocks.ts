import type { Mocked } from 'vitest';
import { Document } from '../../src/modules/documents/entities/document.entity.js';
import { DocumentRepository } from '../../src/modules/documents/repositories/document.repository.js';
import { ProjectOwnershipService } from '../../src/modules/projects/public/project-ownership.service.js';

export type DocumentRepositoryMock = Mocked<
  Pick<
    DocumentRepository,
    | 'create'
    | 'findByIdInProject'
    | 'findAllByProject'
    | 'updateInProject'
    | 'deleteInProject'
  >
>;

export function createDocumentRepositoryMock(): DocumentRepositoryMock {
  return {
    create: vi.fn(),
    findByIdInProject: vi.fn(),
    findAllByProject: vi.fn(),
    updateInProject: vi.fn(),
    deleteInProject: vi.fn(),
  };
}

/** The mock only has the public methods, which is all a service may use. */
export function asDocumentRepository(
  mock: DocumentRepositoryMock,
): DocumentRepository {
  return mock as unknown as DocumentRepository;
}

export type ProjectOwnershipMock = Mocked<
  Pick<ProjectOwnershipService, 'isOwnedBy'>
>;

/** Owns the project by default; tests flip it to model another owner. */
export function createProjectOwnershipMock(owned = true): ProjectOwnershipMock {
  return { isOwnedBy: vi.fn().mockResolvedValue(owned) };
}

export function asProjectOwnership(
  mock: ProjectOwnershipMock,
): ProjectOwnershipService {
  return mock as unknown as ProjectOwnershipService;
}

export const OWNER_ID = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';
export const PROJECT_ID = '0b8f3a52-3c1d-4e7a-9f10-2a3b4c5d6e7f';
export const DOCUMENT_ID = '3d2c1b0a-9f8e-4d7c-8b6a-5f4e3d2c1b0a';

export function buildDocument(overrides: Partial<Document> = {}): Document {
  return Object.assign(new Document(), {
    id: DOCUMENT_ID,
    projectId: PROJECT_ID,
    title: 'Architecture overview',
    content: '# Overview',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}
