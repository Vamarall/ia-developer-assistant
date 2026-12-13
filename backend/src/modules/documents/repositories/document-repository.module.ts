import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../entities/document.entity.js';
import { DocumentRepository } from './document.repository.js';

/** Internal to the documents module: only its own contexts import it. */
@Module({
  imports: [TypeOrmModule.forFeature([Document])],
  providers: [DocumentRepository],
  exports: [DocumentRepository],
})
export class DocumentRepositoryModule {}
