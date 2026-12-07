import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../../repositories/user-repository.module.js';
import { DeleteUserController } from './delete-user.controller.js';
import { DeleteUserService } from './delete-user.service.js';

@Module({
  imports: [UserRepositoryModule],
  controllers: [DeleteUserController],
  providers: [DeleteUserService],
})
export class DeleteUserModule {}
