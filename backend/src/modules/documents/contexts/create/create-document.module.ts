import { Module } from '@nestjs/common';
import { ProjectsPublicModule } from '../../../projects/public/projects-public.module.js';
import { DocumentRepositoryModule } from '../../repositories/document-repository.module.js';
import { CreateDocumentController } from './create-document.controller.js';
import { CreateDocumentService } from './create-document.service.js';

@Module({
  imports: [DocumentRepositoryModule, ProjectsPublicModule],
  controllers: [CreateDocumentController],
  providers: [CreateDocumentService],
})
export class CreateDocumentModule {}
