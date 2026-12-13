import { Injectable } from '@nestjs/common';
import { ProjectRepository } from '../repositories/project.repository.js';

/**
 * Public contract of the projects module for other modules (documents). It
 * answers one question, "does this user own this project?", and exposes no
 * Project entity or repository: the projects module keeps its internals.
 */
@Injectable()
export class ProjectOwnershipService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  /** False when the project does not exist or belongs to someone else. */
  isOwnedBy(projectId: string, ownerId: string): Promise<boolean> {
    return this.projectRepository.existsForOwner(projectId, ownerId);
  }
}
