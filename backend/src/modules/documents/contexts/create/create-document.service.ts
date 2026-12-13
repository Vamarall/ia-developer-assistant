import { Injectable, NotFoundException } from '@nestjs/common';
import { ProjectOwnershipService } from '../../../projects/public/project-ownership.service.js';
import { Document } from '../../entities/document.entity.js';
import { ProjectNotFoundError } from '../../errors/project-not-found.error.js';
import { DocumentRepository } from '../../repositories/document.repository.js';
import { CreateDocumentDto } from './create-document.dto.js';

@Injectable()
export class CreateDocumentService {
  constructor(
    private readonly projectOwnership: ProjectOwnershipService,
    private readonly documentRepository: DocumentRepository,
  ) {}

  async execute(
    projectId: string,
    ownerId: string,
    dto: CreateDocumentDto,
  ): Promise<Document> {
    // Same 404 whether the project does not exist or belongs to someone else:
    // a 403 would confirm that the id exists.
    if (!(await this.projectOwnership.isOwnedBy(projectId, ownerId))) {
      throw new NotFoundException('Project not found.');
    }

    try {
      return await this.documentRepository.create({
        projectId,
        title: dto.title,
        content: dto.content,
      });
    } catch (error) {
      // The project was deleted between the check and the insert: the
      // foreign key rejected the row, so the answer is the same 404.
      if (error instanceof ProjectNotFoundError) {
        throw new NotFoundException('Project not found.');
      }
      throw error;
    }
  }
}
