import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../../repositories/user-repository.module.js';
import { ListUsersController } from './list-users.controller.js';
import { ListUsersService } from './list-users.service.js';

@Module({
  imports: [UserRepositoryModule],
  controllers: [ListUsersController],
  providers: [ListUsersService],
})
export class ListUsersModule {}
