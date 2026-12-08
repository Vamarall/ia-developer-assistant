import { Module } from '@nestjs/common';
import { AuthSharedModule } from '../../shared/auth-shared.module.js';
import { LogoutController } from './logout.controller.js';
import { LogoutService } from './logout.service.js';

@Module({
  imports: [AuthSharedModule],
  controllers: [LogoutController],
  providers: [LogoutService],
})
export class LogoutModule {}
