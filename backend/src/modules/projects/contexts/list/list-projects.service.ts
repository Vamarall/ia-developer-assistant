import { Injectable } from '@nestjs/common';
import { Project } from '../../entities/project.entity.js';
import { ProjectRepository } from '../../repositories/project.repository.js';
import { ListProjectsDto } from './list-projects.dto.js';

export interface ListProjectsResult {
  data: Project[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class ListProjectsService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(
    ownerId: string,
    { page, limit }: ListProjectsDto,
  ): Promise<ListProjectsResult> {
    const { projects, total } = await this.projectRepository.findAllByOwner({
      ownerId,
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: projects,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
