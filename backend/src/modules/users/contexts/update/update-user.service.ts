import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { User } from '../../entities/user.entity.js';
import {
  UpdateUserData,
  UserRepository,
} from '../../repositories/user.repository.js';
import { DuplicateUserEmailError } from '../../errors/duplicate-user-email.error.js';
import { UpdateUserDto } from './update-user.dto.js';

@Injectable()
export class UpdateUserService {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) throw userNotFound();

    if (dto.email !== undefined && dto.email !== user.email) {
      const owner = await this.userRepository.findByEmail(dto.email);
      if (owner && owner.id !== id) throw emailConflict();
    }

    // Copy only the fields that were sent, so absent fields stay untouched.
    const data: UpdateUserData = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.email !== undefined) data.email = dto.email;

    try {
      const updated = await this.userRepository.update(id, data);
      // The user may have been deleted after the existence check.
      if (!updated) throw userNotFound();
      return updated;
    } catch (error) {
      if (error instanceof DuplicateUserEmailError) throw emailConflict();
      throw error;
    }
  }
}

const userNotFound = () => new NotFoundException('User not found.');
const emailConflict = () =>
  new ConflictException('A user with this e-mail already exists.');
