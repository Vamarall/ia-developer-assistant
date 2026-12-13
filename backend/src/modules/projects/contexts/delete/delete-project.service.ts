import { Injectable, NotFoundException } from '@nestjs/common';
import { ProjectRepository } from '../../repositories/project.repository.js';

@Injectable()
export class DeleteProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(id: string, ownerId: string): Promise<void> {
    // A single DELETE ... WHERE id AND owner_id: it both enforces ownership
    // and tells us whether there was something to delete.
    const deleted = await this.projectRepository.deleteForOwner(id, ownerId);
    if (!deleted) throw new NotFoundException('Project not found.');
  }
}
