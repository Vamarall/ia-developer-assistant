import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateProjects1797012578377 implements MigrationInterface {
    name = 'CreateProjects1797012578377'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "projects" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "name" character varying(100) NOT NULL, "description" character varying(500), "context" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_projects_context_length" CHECK ("context" IS NULL OR char_length("context") <= 10000), CONSTRAINT "CHK_projects_name_not_blank" CHECK (char_length(btrim("name")) > 0), CONSTRAINT "PK_6271df0a7aed1d6c0691ce6ac50" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_projects_owner_created_id" ON "projects"  ("owner_id", "created_at", "id") `);
        await queryRunner.query(`ALTER TABLE "projects" ADD CONSTRAINT "FK_b1bd2fbf5d0ef67319c91acb5cf" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "projects" DROP CONSTRAINT "FK_b1bd2fbf5d0ef67319c91acb5cf"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_projects_owner_created_id"`);
        await queryRunner.query(`DROP TABLE "projects"`);
    }

}
