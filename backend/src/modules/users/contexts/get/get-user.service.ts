import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from '../../entities/user.entity.js';
import { UserRepository } from '../../repositories/user.repository.js';

@Injectable()
export class GetUserService {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(id: string): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('User not found.');
    return user;
  }
}
