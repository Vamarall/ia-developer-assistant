import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Project } from '../../entities/project.entity.js';
import {
  ProjectRepository,
  UpdateProjectData,
} from '../../repositories/project.repository.js';
import { UpdateProjectDto } from './update-project.dto.js';

@Injectable()
export class UpdateProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async execute(
    id: string,
    ownerId: string,
    dto: UpdateProjectDto,
  ): Promise<Project> {
    // Copy only the fields that were sent (null included, it means "clear"),
    // so absent fields stay untouched. An explicit allow-list: nothing else
    // from the request can reach the UPDATE.
    const data: UpdateProjectData = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.context !== undefined) data.context = dto.context;

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        'At least one of name, description or context must be provided.',
      );
    }

    // One conditional UPDATE (WHERE id AND owner_id): no separate ownership
    // check that could go stale before the write.
    const updated = await this.projectRepository.updateForOwner(
      id,
      ownerId,
      data,
    );
    if (!updated) throw new NotFoundException('Project not found.');
    return updated;
  }
}
