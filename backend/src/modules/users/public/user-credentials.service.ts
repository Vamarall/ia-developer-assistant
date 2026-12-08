import { Injectable } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository.js';
import { PasswordHasher } from '../security/password-hasher.service.js';

export interface VerifiedUser {
  id: string;
}

/**
 * Public contract of the users module for other modules (auth). It answers
 * "are these credentials valid?" and returns only the user id: the password
 * hash never leaves the users module.
 */
@Injectable()
export class UserCredentialsService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  /** The user, or null when the e-mail or the password is wrong. */
  async verifyCredentials(
    email: string,
    password: string,
  ): Promise<VerifiedUser | null> {
    const found = await this.userRepository.findCredentialsByEmail(email);
    // Never return early for an unknown e-mail: verify() always runs, so the
    // timing is the same whether the account exists or not.
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    return valid && found ? { id: found.id } : null;
  }
}
