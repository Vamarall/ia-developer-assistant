import { Injectable, NotFoundException } from '@nestjs/common';
import { ProjectOwnershipService } from '../../../projects/public/project-ownership.service.js';
import {
  DocumentRepository,
  DocumentSummary,
} from '../../repositories/document.repository.js';
import { ListDocumentsDto } from './list-documents.dto.js';

export interface ListDocumentsResult {
  data: DocumentSummary[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class ListDocumentsService {
  constructor(
    private readonly projectOwnership: ProjectOwnershipService,
    private readonly documentRepository: DocumentRepository,
  ) {}

  async execute(
    projectId: string,
    ownerId: string,
    { page, limit }: ListDocumentsDto,
  ): Promise<ListDocumentsResult> {
    // 404, not an empty list: an empty page would confirm nothing, but it
    // would hide that the project is not the caller's.
    if (!(await this.projectOwnership.isOwnedBy(projectId, ownerId))) {
      throw new NotFoundException('Project not found.');
    }

    const { documents, total } = await this.documentRepository.findAllByProject(
      { projectId, skip: (page - 1) * limit, take: limit },
    );

    return {
      data: documents,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
