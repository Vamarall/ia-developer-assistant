import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Document } from '../entities/document.entity.js';
import { ProjectNotFoundError } from '../errors/project-not-found.error.js';

export type CreateDocumentData = Pick<
  Document,
  'projectId' | 'title' | 'content'
>;

// projectId is deliberately absent: a document cannot move between projects.
export type UpdateDocumentData = Partial<Pick<Document, 'title' | 'content'>>;

/** What a listing returns: everything but the (possibly large) content. */
export type DocumentSummary = Pick<
  Document,
  'id' | 'projectId' | 'title' | 'createdAt' | 'updatedAt'
>;

export interface FindDocumentsByProjectOptions {
  projectId: string;
  skip: number;
  take: number;
}

export interface FindDocumentsByProjectResult {
  documents: DocumentSummary[];
  total: number;
}

const PG_FOREIGN_KEY_VIOLATION = '23503';

/**
 * Every read and write is scoped by project: there is no method that finds a
 * document by id alone, so a document id from another project never matches.
 * Whether the caller owns the project is checked by the services, through
 * the projects module's public contract.
 */
@Injectable()
export class DocumentRepository {
  constructor(
    @InjectRepository(Document)
    private readonly repository: Repository<Document>,
  ) {}

  async create(data: CreateDocumentData): Promise<Document> {
    try {
      return await this.repository.save(this.repository.create(data));
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code ===
          PG_FOREIGN_KEY_VIOLATION
      ) {
        throw new ProjectNotFoundError();
      }
      throw error;
    }
  }

  findByIdInProject(id: string, projectId: string): Promise<Document | null> {
    return this.repository.findOneBy({ id, projectId });
  }

  async findAllByProject({
    projectId,
    skip,
    take,
  }: FindDocumentsByProjectOptions): Promise<FindDocumentsByProjectResult> {
    const [documents, total] = await this.repository
      .createQueryBuilder('document')
      // Explicit column list: content is never read for a listing.
      .select([
        'document.id',
        'document.projectId',
        'document.title',
        'document.createdAt',
        'document.updatedAt',
      ])
      .where('document.projectId = :projectId', { projectId })
      // createdAt alone is not unique; id breaks ties so pages never overlap.
      .orderBy('document.createdAt', 'DESC')
      .addOrderBy('document.id', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();
    return { documents, total };
  }

  /**
   * Updates only the given fields of a document in the given project. The
   * project is part of the UPDATE's WHERE clause, so a document of another
   * project is never touched. Returns null when there is no such document.
   */
  async updateInProject(
    id: string,
    projectId: string,
    data: UpdateDocumentData,
  ): Promise<Document | null> {
    const result = await this.repository.update({ id, projectId }, data);
    if (result.affected === 0) return null;
    return this.findByIdInProject(id, projectId);
  }

  /** Hard delete, scoped by project. Returns false when nothing was deleted. */
  async deleteInProject(id: string, projectId: string): Promise<boolean> {
    const result = await this.repository.delete({ id, projectId });
    return (result.affected ?? 0) > 0;
  }
}
