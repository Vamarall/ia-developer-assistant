import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Project } from '../../entities/project.entity.js';
import { OwnerNotFoundError } from '../../errors/owner-not-found.error.js';
import { ProjectRepository } from '../../repositories/project.repository.js';
import { CreateProjectDto } from './create-project.dto.js';

@Injectable()
export class CreateProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(ownerId: string, dto: CreateProjectDto): Promise<Project> {
    try {
      return await this.projectRepository.create({
        ownerId,
        name: dto.name,
        description: dto.description ?? null,
        context: dto.context ?? null,
      });
    } catch (error) {
      // The token is valid but its user no longer exists: the caller's
      // identity is gone, so this is an authentication failure, not a 500.
      if (error instanceof OwnerNotFoundError) {
        throw new UnauthorizedException('Authenticated user no longer exists.');
      }
      throw error;
    }
  }
}
