import { Module } from '@nestjs/common';
import { CreateDocumentModule } from './contexts/create/create-document.module.js';
import { DeleteDocumentModule } from './contexts/delete/delete-document.module.js';
import { GetDocumentModule } from './contexts/get/get-document.module.js';
import { ListDocumentsModule } from './contexts/list/list-documents.module.js';
import { UpdateDocumentModule } from './contexts/update/update-document.module.js';

/**
 * Exports nothing: no other module needs documents yet. It depends on the
 * projects module only through ProjectsPublicModule (ownership checks), and
 * the projects module knows nothing about documents, so there is no cycle.
 */
@Module({
  imports: [
    CreateDocumentModule,
    ListDocumentsModule,
    GetDocumentModule,
    UpdateDocumentModule,
    DeleteDocumentModule,
  ],
})
export class DocumentsModule {}
