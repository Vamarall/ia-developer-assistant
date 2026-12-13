import { Module } from '@nestjs/common';
import { CreateProjectModule } from './contexts/create/create-project.module.js';
import { DeleteProjectModule } from './contexts/delete/delete-project.module.js';
import { GetProjectModule } from './contexts/get/get-project.module.js';
import { ListProjectsModule } from './contexts/list/list-projects.module.js';
import { UpdateProjectModule } from './contexts/update/update-project.module.js';

/**
 * Exports nothing: no other module needs projects yet. The entity and the
 * repository stay internal, shared only by these contexts.
 */
@Module({
  imports: [
    CreateProjectModule,
    ListProjectsModule,
    GetProjectModule,
    UpdateProjectModule,
    DeleteProjectModule,
  ],
})
export class ProjectsModule {}
