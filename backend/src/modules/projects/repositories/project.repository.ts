import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Project } from '../entities/project.entity.js';
import { OwnerNotFoundError } from '../errors/owner-not-found.error.js';

export type CreateProjectData = Pick<Project, 'ownerId' | 'name'> &
  Partial<Pick<Project, 'description' | 'context'>>;

// ownerId is deliberately absent: ownership cannot be transferred.
export type UpdateProjectData = Partial<
  Pick<Project, 'name' | 'description' | 'context'>
>;

export interface FindProjectsByOwnerOptions {
  ownerId: string;
  skip: number;
  take: number;
}

export interface FindProjectsByOwnerResult {
  projects: Project[];
  total: number;
}

const PG_FOREIGN_KEY_VIOLATION = '23503';

/**
 * Every read and write is scoped by owner: there is no method that finds a
 * project by id alone, so a caller cannot forget the ownership check.
 */
@Injectable()
export class ProjectRepository {
  constructor(
    @InjectRepository(Project)
    private readonly repository: Repository<Project>,
  ) {}

  async create(data: CreateProjectData): Promise<Project> {
    try {
      return await this.repository.save(this.repository.create(data));
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code ===
          PG_FOREIGN_KEY_VIOLATION
      ) {
        throw new OwnerNotFoundError();
      }
      throw error;
    }
  }

  findByIdForOwner(id: string, ownerId: string): Promise<Project | null> {
    return this.repository.findOneBy({ id, ownerId });
  }

  /** Ownership check without loading the row (SELECT 1 ... LIMIT 1). */
  existsForOwner(id: string, ownerId: string): Promise<boolean> {
    return this.repository.existsBy({ id, ownerId });
  }

  async findAllByOwner({
    ownerId,
    skip,
    take,
  }: FindProjectsByOwnerOptions): Promise<FindProjectsByOwnerResult> {
    const [projects, total] = await this.repository
      .createQueryBuilder('project')
      .where('project.ownerId = :ownerId', { ownerId })
      // createdAt alone is not unique; id breaks ties so pages never overlap.
      .orderBy('project.createdAt', 'DESC')
      .addOrderBy('project.id', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();
    return { projects, total };
  }

  /**
   * Updates only the given fields of a project the owner owns. Ownership is
   * part of the UPDATE's WHERE clause, so another user's project is never
   * touched. Returns null when no such project exists for this owner.
   */
  async updateForOwner(
    id: string,
    ownerId: string,
    data: UpdateProjectData,
  ): Promise<Project | null> {
    const result = await this.repository.update({ id, ownerId }, data);
    if (result.affected === 0) return null;
    return this.findByIdForOwner(id, ownerId);
  }

  /** Hard delete, scoped by owner. Returns false when nothing was deleted. */
  async deleteForOwner(id: string, ownerId: string): Promise<boolean> {
    const result = await this.repository.delete({ id, ownerId });
    return (result.affected ?? 0) > 0;
  }
}
