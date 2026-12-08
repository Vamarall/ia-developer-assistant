import { Module } from '@nestjs/common';
import { UsersPublicModule } from '../../../users/public/users-public.module.js';
import { AuthSharedModule } from '../../shared/auth-shared.module.js';
import { LoginController } from './login.controller.js';
import { LoginService } from './login.service.js';

@Module({
  imports: [AuthSharedModule, UsersPublicModule],
  controllers: [LoginController],
  providers: [LoginService],
})
export class LoginModule {}
