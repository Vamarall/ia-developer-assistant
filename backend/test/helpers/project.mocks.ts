import type { Mocked } from 'vitest';
import { Project } from '../../src/modules/projects/entities/project.entity.js';
import { ProjectRepository } from '../../src/modules/projects/repositories/project.repository.js';

export type ProjectRepositoryMock = Mocked<
  Pick<
    ProjectRepository,
    | 'create'
    | 'findByIdForOwner'
    | 'existsForOwner'
    | 'findAllByOwner'
    | 'updateForOwner'
    | 'deleteForOwner'
  >
>;

export function createProjectRepositoryMock(): ProjectRepositoryMock {
  return {
    create: vi.fn(),
    findByIdForOwner: vi.fn(),
    existsForOwner: vi.fn(),
    findAllByOwner: vi.fn(),
    updateForOwner: vi.fn(),
    deleteForOwner: vi.fn(),
  };
}

/** The mock only has the public methods, which is all a service may use. */
export function asProjectRepository(
  mock: ProjectRepositoryMock,
): ProjectRepository {
  return mock as unknown as ProjectRepository;
}

export const OWNER_ID = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';

export function buildProject(overrides: Partial<Project> = {}): Project {
  return Object.assign(new Project(), {
    id: '0b8f3a52-3c1d-4e7a-9f10-2a3b4c5d6e7f',
    ownerId: OWNER_ID,
    name: 'Billing service',
    description: null,
    context: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}
