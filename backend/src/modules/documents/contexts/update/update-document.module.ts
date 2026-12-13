import { Module } from '@nestjs/common';
import { ProjectsPublicModule } from '../../../projects/public/projects-public.module.js';
import { DocumentRepositoryModule } from '../../repositories/document-repository.module.js';
import { UpdateDocumentController } from './update-document.controller.js';
import { UpdateDocumentService } from './update-document.service.js';

@Module({
  imports: [DocumentRepositoryModule, ProjectsPublicModule],
  controllers: [UpdateDocumentController],
  providers: [UpdateDocumentService],
})
export class UpdateDocumentModule {}
