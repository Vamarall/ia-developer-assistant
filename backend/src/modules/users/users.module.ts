import { Module } from '@nestjs/common';
import { CreateUserModule } from './contexts/create/create-user.module.js';
import { DeleteUserModule } from './contexts/delete/delete-user.module.js';
import { GetUserModule } from './contexts/get/get-user.module.js';
import { ListUsersModule } from './contexts/list/list-users.module.js';
import { UpdateUserModule } from './contexts/update/update-user.module.js';

@Module({
  imports: [
    CreateUserModule,
    GetUserModule,
    ListUsersModule,
    UpdateUserModule,
    DeleteUserModule,
  ],
})
export class UsersModule {}
