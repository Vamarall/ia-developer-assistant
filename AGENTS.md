# AGENTS.md

Instructions for coding agents working in this repository. Backend-specific instructions (NestJS, ESM, tests) are in [`backend/AGENTS.md`](backend/AGENTS.md).

## Database schema documentation

The database schema is documented in two places, and both must always describe the schema that the migrations produce:

1. [`docs/database/schema.dbml`](docs/database/schema.dbml) is the detailed schema: every table, column, type, nullability, default, primary key, foreign key (with its `ON DELETE` / `ON UPDATE` rule), unique constraint, index and `CHECK` constraint, with the names the migrations give them.
2. The **Database Architecture** section of the root [`README.md`](README.md) has a Mermaid `erDiagram` that GitHub renders, plus a short table of the relationships.

### When to update them

Update both, in the same change, whenever a change affects the database schema. For example:

- a new, changed or removed migration in `backend/src/database/migrations/`;
- a new, changed or removed TypeORM entity (`backend/src/modules/*/entities/*.entity.ts`), or a change to its columns, relations, `@Index`, `@Unique` or `@Check` decorators;
- a new PostgreSQL extension, enum type or other database object that the schema depends on.

A change that touches the schema but leaves either representation out of date is not finished.

### How to update them

- Document only what migrations actually create. Do not add planned or hypothetical tables, columns or relationships.
- The migrations are what the database runs. If an entity and a migration disagree, document what the migration creates and report the difference to the user; do not fix it silently.
- In `schema.dbml`, copy constraint and index names from the migration SQL, and update the `Last synchronized with migration` line at the top of the file.
- In the Mermaid diagram, keep the attribute types as single words (`varchar`, `timestamptz`) and put lengths and notes in the quoted comment, so GitHub can still render it. Mark keys with `PK`, `FK` and `UK`, and use crow's-foot cardinalities that match the foreign keys (`||--o{` for a required one-to-many relation).
- Keep the relationships table and the indexes paragraph in the README in step with the diagram.
- Write this documentation in English.
