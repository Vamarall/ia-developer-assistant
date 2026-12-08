import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';
import { DuplicateUserEmailError } from '../errors/duplicate-user-email.error.js';

export type CreateUserData = Pick<User, 'name' | 'email'> & {
  passwordHash: string;
};
// Profile fields only: the password hash is never changed through update().
export type UpdateUserData = Partial<Pick<User, 'name' | 'email'>>;

export interface UserCredentials {
  id: string;
  passwordHash: string | null;
}

export interface FindAllUsersOptions {
  skip: number;
  take: number;
  search?: string;
}

export interface FindAllUsersResult {
  users: User[];
  total: number;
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
    let user: User;
    try {
      user = await this.repository.save(this.repository.create(data));
    } catch (error) {
      throw this.translateError(error);
    }
    // save() returns the object it was given, hash included: drop it so the
    // caller (and the HTTP response) only ever sees the public fields.
    delete user.passwordHash;
    return user;
  }

  findById(id: string): Promise<User | null> {
    return this.repository.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findOneBy({ email });
  }

  /**
   * The only read that includes the password hash. Used by the public
   * credentials contract; nothing outside the users module calls it.
   */
  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    const user = await this.repository
      .createQueryBuilder('user')
      .select('user.id')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
    return user
      ? { id: user.id, passwordHash: user.passwordHash ?? null }
      : null;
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
