import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../../repositories/user-repository.module.js';
import { PasswordHasherModule } from '../../security/password-hasher.module.js';
import { CreateUserController } from './create-user.controller.js';
import { CreateUserService } from './create-user.service.js';

@Module({
  imports: [UserRepositoryModule, PasswordHasherModule],
  controllers: [CreateUserController],
  providers: [CreateUserService],
})
export class CreateUserModule {}
