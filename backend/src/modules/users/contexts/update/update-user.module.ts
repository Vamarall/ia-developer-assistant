import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../../repositories/user-repository.module.js';
import { UpdateUserController } from './update-user.controller.js';
import { UpdateUserService } from './update-user.service.js';

@Module({
  imports: [UserRepositoryModule],
  controllers: [UpdateUserController],
  providers: [UpdateUserService],
})
export class UpdateUserModule {}
