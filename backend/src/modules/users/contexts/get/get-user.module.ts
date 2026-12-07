import { Module } from '@nestjs/common';
import { UserRepositoryModule } from '../../repositories/user-repository.module.js';
import { GetUserController } from './get-user.controller.js';
import { GetUserService } from './get-user.service.js';

@Module({
  imports: [UserRepositoryModule],
  controllers: [GetUserController],
  providers: [GetUserService],
})
export class GetUserModule {}
