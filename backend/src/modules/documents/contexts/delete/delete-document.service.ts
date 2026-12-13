import { Injectable, NotFoundException } from '@nestjs/common';
import { ProjectOwnershipService } from '../../../projects/public/project-ownership.service.js';
import { DocumentRepository } from '../../repositories/document.repository.js';

@Injectable()
export class DeleteDocumentService {
  constructor(
    private readonly projectOwnership: ProjectOwnershipService,
    private readonly documentRepository: DocumentRepository,
  ) {}

  async execute(id: string, projectId: string, ownerId: string): Promise<void> {
    if (!(await this.projectOwnership.isOwnedBy(projectId, ownerId))) {
      throw new NotFoundException('Project not found.');
    }

    // A single DELETE ... WHERE id AND project_id: it both scopes the
    // document to the project and tells us whether there was one.
    const deleted = await this.documentRepository.deleteInProject(
      id,
      projectId,
    );
    if (!deleted) throw new NotFoundException('Document not found.');
  }
}
