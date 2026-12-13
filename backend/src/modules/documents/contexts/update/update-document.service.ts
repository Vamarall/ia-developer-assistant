import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProjectOwnershipService } from '../../../projects/public/project-ownership.service.js';
import { Document } from '../../entities/document.entity.js';
import {
  DocumentRepository,
  UpdateDocumentData,
} from '../../repositories/document.repository.js';
import { UpdateDocumentDto } from './update-document.dto.js';

@Injectable()
export class UpdateDocumentService {
  constructor(
    private readonly projectOwnership: ProjectOwnershipService,
    private readonly documentRepository: DocumentRepository,
  ) {}

  async execute(
    id: string,
    projectId: string,
    ownerId: string,
    dto: UpdateDocumentDto,
  ): Promise<Document> {
    // Copy only the fields that were sent, so absent fields stay untouched.
    // An explicit allow-list: nothing else from the request (projectId
    // included) can reach the UPDATE.
    const data: UpdateDocumentData = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.content !== undefined) data.content = dto.content;

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        'At least one of title or content must be provided.',
      );
    }

    if (!(await this.projectOwnership.isOwnedBy(projectId, ownerId))) {
      throw new NotFoundException('Project not found.');
    }

    // One conditional UPDATE (WHERE id AND project_id).
    const updated = await this.documentRepository.updateInProject(
      id,
      projectId,
      data,
    );
    if (!updated) throw new NotFoundException('Document not found.');
    return updated;
  }
}
