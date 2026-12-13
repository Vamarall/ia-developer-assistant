import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../../repositories/project-repository.module.js';
import { UpdateProjectController } from './update-project.controller.js';
import { UpdateProjectService } from './update-project.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [UpdateProjectController],
  providers: [UpdateProjectService],
})
export class UpdateProjectModule {}
