import { Module } from '@nestjs/common';
import { ProjectsPublicModule } from '../../../projects/public/projects-public.module.js';
import { DocumentRepositoryModule } from '../../repositories/document-repository.module.js';
import { DeleteDocumentController } from './delete-document.controller.js';
import { DeleteDocumentService } from './delete-document.service.js';

@Module({
  imports: [DocumentRepositoryModule, ProjectsPublicModule],
  controllers: [DeleteDocumentController],
  providers: [DeleteDocumentService],
})
export class DeleteDocumentModule {}
