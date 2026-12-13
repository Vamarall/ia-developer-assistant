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
import { User } from '../../users/entities/user.entity.js';

export const PROJECT_NAME_MAX_LENGTH = 100;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 500;
export const PROJECT_CONTEXT_MAX_LENGTH = 10_000;

/**
 * A project always belongs to exactly one user (its owner). Ownership is
 * fixed at creation: no route can change `ownerId`.
 *
 * The CHECK constraints repeat the DTO rules in the database (defense in
 * depth): even a bug or a manual script cannot store a blank name or an
 * oversized context.
 */
@Entity('projects')
// Serves "list my projects, newest first": WHERE owner_id = ? ORDER BY
// created_at DESC, id DESC is a (backward) scan of this index. owner_id is
// the leading column, so it also serves the foreign key (cascade deletes).
@Index('IDX_projects_owner_created_id', ['ownerId', 'createdAt', 'id'])
@Check('CHK_projects_name_not_blank', `char_length(btrim("name")) > 0`)
@Check(
  'CHK_projects_context_length',
  `"context" IS NULL OR char_length("context") <= ${PROJECT_CONTEXT_MAX_LENGTH}`,
)
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  // Database-level reference only (no inverse side on User), like
  // AuthSession: the users module knows nothing about projects. Never loaded,
  // so no user data can leak into a project response. Deleting a user deletes
  // their projects.
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: User;

  @Column({ type: 'varchar', length: PROJECT_NAME_MAX_LENGTH })
  name: string;

  @Column({
    type: 'varchar',
    length: PROJECT_DESCRIPTION_MAX_LENGTH,
    nullable: true,
  })
  description: string | null;

  // text, not varchar(10000): the limit is a business rule, enforced by the
  // DTO and the CHECK constraint above.
  @Column({ type: 'text', nullable: true })
  context: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
