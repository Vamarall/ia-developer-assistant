import { Injectable, NotFoundException } from '@nestjs/common';
import { Project } from '../../entities/project.entity.js';
import { ProjectRepository } from '../../repositories/project.repository.js';

@Injectable()
export class GetProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(id: string, ownerId: string): Promise<Project> {
    const project = await this.projectRepository.findByIdForOwner(id, ownerId);
    // Same 404 whether the project does not exist or belongs to someone else:
    // a 403 would confirm that the id exists.
    if (!project) throw new NotFoundException('Project not found.');
    return project;
  }
}
