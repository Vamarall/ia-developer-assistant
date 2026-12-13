import { Module } from '@nestjs/common';
import { ProjectsPublicModule } from '../../../projects/public/projects-public.module.js';
import { DocumentRepositoryModule } from '../../repositories/document-repository.module.js';
import { ListDocumentsController } from './list-documents.controller.js';
import { ListDocumentsService } from './list-documents.service.js';

@Module({
  imports: [DocumentRepositoryModule, ProjectsPublicModule],
  controllers: [ListDocumentsController],
  providers: [ListDocumentsService],
})
export class ListDocumentsModule {}
