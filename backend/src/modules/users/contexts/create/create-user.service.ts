import { ConflictException, Injectable } from '@nestjs/common';
import { User } from '../../entities/user.entity.js';
import { UserRepository } from '../../repositories/user.repository.js';
import { DuplicateUserEmailError } from '../../errors/duplicate-user-email.error.js';
import { CreateUserDto } from './create-user.dto.js';

@Injectable()
export class CreateUserService {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(dto: CreateUserDto): Promise<User> {
    // Fast path: gives a clear error in the common case.
    if (await this.userRepository.findByEmail(dto.email)) {
      throw emailConflict();
    }

    try {
      return await this.userRepository.create({
        name: dto.name,
        email: dto.email,
      });
    } catch (error) {
      // Safety net: another request may have created the same e-mail between
      // the check above and this insert. The unique constraint catches it.
      if (error instanceof DuplicateUserEmailError) throw emailConflict();
      throw error;
    }
  }
}

const emailConflict = () =>
  new ConflictException('A user with this e-mail already exists.');
