import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from '../entities/project.entity.js';
import { ProjectRepository } from './project.repository.js';

/** Internal to the projects module: only its own contexts import it. */
@Module({
  imports: [TypeOrmModule.forFeature([Project])],
  providers: [ProjectRepository],
  exports: [ProjectRepository],
})
export class ProjectRepositoryModule {}
