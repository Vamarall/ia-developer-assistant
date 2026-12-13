import { Module } from '@nestjs/common';
import { ProjectRepositoryModule } from '../repositories/project-repository.module.js';
import { ProjectOwnershipService } from './project-ownership.service.js';

/**
 * What other modules may use from the projects module. It exports the
 * contract only: ProjectRepository stays internal.
 */
@Module({
  imports: [ProjectRepositoryModule],
  providers: [ProjectOwnershipService],
  exports: [ProjectOwnershipService],
})
export class ProjectsPublicModule {}
