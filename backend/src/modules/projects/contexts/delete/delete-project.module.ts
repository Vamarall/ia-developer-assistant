import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../../repositories/project-repository.module.js';
import { DeleteProjectController } from './delete-project.controller.js';
import { DeleteProjectService } from './delete-project.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [DeleteProjectController],
  providers: [DeleteProjectService],
})
export class DeleteProjectModule {}
