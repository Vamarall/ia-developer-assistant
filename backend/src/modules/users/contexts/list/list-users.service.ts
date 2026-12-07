import { Injectable } from '@nestjs/common';
import { User } from '../../entities/user.entity.js';
import { UserRepository } from '../../repositories/user.repository.js';
import { ListUsersDto } from './list-users.dto.js';

export interface ListUsersResult {
  data: User[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class ListUsersService {
  constructor(private readonly userRepository: UserRepository) {}

  async execute({
    page,
    limit,
    search,
  }: ListUsersDto): Promise<ListUsersResult> {
    const { users, total } = await this.userRepository.findAll({
      skip: (page - 1) * limit,
      take: limit,
      search,
    });

    return {
      data: users,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
