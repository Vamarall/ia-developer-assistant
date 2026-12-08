import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../repositories/user-repository.module.js';
import { PasswordHasherModule } from '../security/password-hasher.module.js';
import { UserCredentialsService } from './user-credentials.service.js';

/**
 * What other modules may use from the users module. It exports the
 * contract only: UserRepository stays internal.
 */
@Module({
  imports: [UserRepositoryModule, PasswordHasherModule],
  providers: [UserCredentialsService],
  exports: [UserCredentialsService],
})
export class UsersPublicModule {}
