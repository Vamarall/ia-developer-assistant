import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateDocuments1797127240347 implements MigrationInterface {
    name = 'CreateDocuments1797127240347'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "project_id" uuid NOT NULL, "title" character varying(255) NOT NULL, "content" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_documents_content_length" CHECK (char_length("content") <= 50000), CONSTRAINT "CHK_documents_content_not_blank" CHECK ("content" ~ '\\S'), CONSTRAINT "CHK_documents_title_not_blank" CHECK (char_length(btrim("title")) > 0), CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_documents_project_created_id" ON "documents"  ("project_id", "created_at", "id") `);
        await queryRunner.query(`ALTER TABLE "documents" ADD CONSTRAINT "FK_e156b298c20873e14c362e789bf" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "FK_e156b298c20873e14c362e789bf"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_documents_project_created_id"`);
        await queryRunner.query(`DROP TABLE "documents"`);
    }

}
