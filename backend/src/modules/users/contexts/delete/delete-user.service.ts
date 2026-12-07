import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from '../../repositories/user.repository.js';

@Injectable()
export class DeleteUserService {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(id: string): Promise<void> {
    // A single DELETE tells us whether the row existed: no separate lookup,
    // so there is no window between "check" and "delete".
    const deleted = await this.userRepository.delete(id);
    if (!deleted) throw new NotFoundException('User not found.');
  }
}
