import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity.js';

export const DOCUMENT_TITLE_MAX_LENGTH = 255;
export const DOCUMENT_CONTENT_MAX_LENGTH = 50_000;

/**
 * A document always belongs to exactly one project. The project is fixed at
 * creation: no route can change `projectId`.
 *
 * The CHECK constraints repeat the DTO rules in the database (defense in
 * depth): even a bug or a manual script cannot store a blank title, blank
 * content or oversized content.
 */
@Entity('documents')
// Serves "list a project's documents, newest first": WHERE project_id = ?
// ORDER BY created_at DESC, id DESC is a (backward) scan of this index.
// project_id is the leading column, so it also serves the foreign key
// (cascade deletes when a project is deleted).
@Index('IDX_documents_project_created_id', ['projectId', 'createdAt', 'id'])
@Check('CHK_documents_title_not_blank', `char_length(btrim("title")) > 0`)
// '\S' (any non-whitespace character) instead of btrim: btrim only strips
// spaces, and content made only of newlines or tabs is still empty.
@Check('CHK_documents_content_not_blank', `"content" ~ '\\S'`)
@Check(
  'CHK_documents_content_length',
  `char_length("content") <= ${DOCUMENT_CONTENT_MAX_LENGTH}`,
)
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId: string;

  // Database-level reference only (no inverse side on Project): the projects
  // module knows nothing about documents. Never loaded, so no project data
  // can leak into a document response. Deleting a project (hard delete)
  // deletes its documents; deleting a user cascades users -> projects ->
  // documents.
  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: Project;

  @Column({ type: 'varchar', length: DOCUMENT_TITLE_MAX_LENGTH })
  title: string;

  // text, not varchar(50000): the limit is a business rule, enforced by the
  // DTO and the CHECK constraint above.
  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
