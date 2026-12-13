import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../../repositories/project-repository.module.js';
import { CreateProjectController } from './create-project.controller.js';
import { CreateProjectService } from './create-project.service.js';

@Module({
  imports: [ProjectRepositoryModule],
  controllers: [CreateProjectController],
  providers: [CreateProjectService],
})
export class CreateProjectModule {}
