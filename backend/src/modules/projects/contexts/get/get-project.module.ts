import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../../repositories/project-repository.module.js';
import { GetProjectController } from './get-project.controller.js';
import { GetProjectService } from './get-project.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [GetProjectController],
  providers: [GetProjectService],
})
export class GetProjectModule {}
