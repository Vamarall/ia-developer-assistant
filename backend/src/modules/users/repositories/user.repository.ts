import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';

export type CreateUserData = Pick<User, 'name' | 'email'>;
export type UpdateUserData = Partial<CreateUserData>;

export interface FindAllUsersOptions {
  skip: number;
  take: number;
  search?: string;
}

export interface FindAllUsersResult {
  users: User[];
  total: number;
}

/**
 * Thrown when the database rejects a write because the e-mail is already
 * taken (unique constraint). It carries no HTTP meaning: services decide how
 * to expose it.
 */
export class DuplicateUserEmailError extends Error {
  constructor() {
    super('A user with this e-mail already exists.');
    this.name = 'DuplicateUserEmailError';
  }
}

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class UserRepository {
  private readonly emailUniqueConstraint: string | undefined;

  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {
    // Read the constraint name from the entity metadata instead of
    // hard-coding the generated name (UQ_...).
    this.emailUniqueConstraint = repository.metadata.uniques.find((unique) =>
      unique.columns.some((column) => column.propertyName === 'email'),
    )?.name;
  }

  async create(data: CreateUserData): Promise<User> {
    try {
      return await this.repository.save(this.repository.create(data));
    } catch (error) {
      throw this.translateError(error);
    }
  }

  findById(id: string): Promise<User | null> {
    return this.repository.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findOneBy({ email });
  }

  async findAll({
    skip,
    take,
    search,
  }: FindAllUsersOptions): Promise<FindAllUsersResult> {
    const query = this.repository
      .createQueryBuilder('user')
      // createdAt alone is not unique; id breaks ties so pages never overlap.
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'DESC')
      .skip(skip)
      .take(take);

    if (search) {
      query.where('(user.name ILIKE :search OR user.email ILIKE :search)', {
        search: `%${escapeLikePattern(search)}%`,
      });
    }

    const [users, total] = await query.getManyAndCount();
    return { users, total };
  }

  /** Updates only the given fields. Returns null when the user does not exist. */
  async update(id: string, data: UpdateUserData): Promise<User | null> {
    if (Object.keys(data).length > 0) {
      try {
        const result = await this.repository.update({ id }, data);
        if (result.affected === 0) return null;
      } catch (error) {
        throw this.translateError(error);
      }
    }
    return this.findById(id);
  }

  /** Returns false when there was no user to delete. */
  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete({ id });
    return (result.affected ?? 0) > 0;
  }

  private translateError(error: unknown): unknown {
    if (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string; constraint?: string }).code ===
        PG_UNIQUE_VIOLATION &&
      (error.driverError as { constraint?: string }).constraint ===
        this.emailUniqueConstraint
    ) {
      return new DuplicateUserEmailError();
    }
    return error;
  }
}

/** Escapes LIKE wildcards so user input is matched literally. */
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
