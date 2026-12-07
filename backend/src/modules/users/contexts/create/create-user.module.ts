import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../../repositories/user-repository.module.js';
import { CreateUserController } from './create-user.controller.js';
import { CreateUserService } from './create-user.service.js';

@Module({
  imports: [UserRepositoryModule],
  controllers: [CreateUserController],
  providers: [CreateUserService],
})
export class CreateUserModule {}
