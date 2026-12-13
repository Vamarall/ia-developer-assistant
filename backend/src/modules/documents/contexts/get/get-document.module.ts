import { Module } from '@nestjs/common';
import { ProjectsPublicModule } from '../../../projects/public/projects-public.module.js';
import { DocumentRepositoryModule } from '../../repositories/document-repository.module.js';
import { GetDocumentController } from './get-document.controller.js';
import { GetDocumentService } from './get-document.service.js';

@Module({
  imports: [DocumentRepositoryModule, ProjectsPublicModule],
  controllers: [GetDocumentController],
  providers: [GetDocumentService],
})
export class GetDocumentModule {}
