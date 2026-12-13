import { Injectable, NotFoundException } from '@nestjs/common';
import { ProjectOwnershipService } from '../../../projects/public/project-ownership.service.js';
import { Document } from '../../entities/document.entity.js';
import { DocumentRepository } from '../../repositories/document.repository.js';

@Injectable()
export class GetDocumentService {
  constructor(
    private readonly projectOwnership: ProjectOwnershipService,
    private readonly documentRepository: DocumentRepository,
  ) {}

  async execute(
    id: string,
    projectId: string,
    ownerId: string,
  ): Promise<Document> {
    if (!(await this.projectOwnership.isOwnedBy(projectId, ownerId))) {
      throw new NotFoundException('Project not found.');
    }

    // Scoped by project: a document id from another project never matches.
    const document = await this.documentRepository.findByIdInProject(
      id,
      projectId,
    );
    if (!document) throw new NotFoundException('Document not found.');
    return document;
  }
}
