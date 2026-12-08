import { Module } from '@nestjs/common';
import { AuthSharedModule } from '../../shared/auth-shared.module.js';
import { RefreshController } from './refresh.controller.js';
import { RefreshService } from './refresh.service.js';

@Module({
  imports: [AuthSharedModule],
  controllers: [RefreshController],
  providers: [RefreshService],
})
export class RefreshModule {}
