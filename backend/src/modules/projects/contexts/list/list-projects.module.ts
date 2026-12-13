import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../../repositories/project-repository.module.js';
import { ListProjectsController } from './list-projects.controller.js';
import { ListProjectsService } from './list-projects.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [ListProjectsController],
  providers: [ListProjectsService],
})
export class ListProjectsModule {}
