import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRentalFeatures1798706477750 implements MigrationInterface {
  name = 'AddRentalFeatures1798706477750';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."saved_searches_page_enum" AS ENUM('rent', 'buy')`,
    );
    await queryRunner.query(
      `CREATE TABLE "saved_searches" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "name" character varying(100) NOT NULL, "page" "public"."saved_searches_page_enum" NOT NULL, "queryString" character varying(1000) NOT NULL, "alertsEnabled" boolean NOT NULL DEFAULT false, "checkedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d9a53c71ccc5cf66dcdc5b33dfe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_507a6228007bed5e89b3a29157" ON "saved_searches" ("userId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."property_events_type_enum" AS ENUM('created', 'updated', 'removed', 'blocked', 'unblocked')`,
    );
    await queryRunner.query(
      `CREATE TABLE "property_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "propertyId" uuid NOT NULL, "actorId" uuid, "type" "public"."property_events_type_enum" NOT NULL, "changes" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f025b828d88ba479775e771f51a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f9f7216d6084e591c25d217c66" ON "property_events" ("propertyId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."emails_status_enum" AS ENUM('pending', 'sent', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "emails" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "recipient" character varying NOT NULL, "subject" character varying NOT NULL, "text" text NOT NULL, "status" "public"."emails_status_enum" NOT NULL DEFAULT 'pending', "attempts" integer NOT NULL DEFAULT '0', "nextAttemptAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "lastError" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a54dcebef8d05dca7e839749571" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ce483e2ed6ce2171a8d38c4e15" ON "emails" ("nextAttemptAt") WHERE "status" = 'pending'`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."inquiries_status_enum" AS ENUM('new', 'answered', 'closed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "inquiries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "senderName" character varying(100) NOT NULL, "senderEmail" character varying(255) NOT NULL, "message" text NOT NULL, "status" "public"."inquiries_status_enum" NOT NULL DEFAULT 'new', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "propertyId" uuid NOT NULL, CONSTRAINT "PK_ceacaa439988b25eb9459e694d9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c90e8061b392ff6c388a52fed" ON "inquiries" ("propertyId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "properties" ADD "blockReason" character varying(500)`,
    );
    await queryRunner.query(
      `ALTER TABLE "properties" ADD "publishedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `UPDATE "properties" SET "publishedAt" = "createdAt" WHERE "isActive" OR "availabilityStatus" = 'rented' OR EXISTS (SELECT 1 FROM "applications" WHERE "applications"."propertyId" = "properties"."id")`,
    );
    // Before this change a rental could end without freeing the listing, and a rented listing could be public.
    await queryRunner.query(
      `UPDATE "properties" SET "availabilityStatus" = 'available' WHERE "availabilityStatus" = 'rented' AND NOT EXISTS (SELECT 1 FROM "applications" WHERE "applications"."propertyId" = "properties"."id" AND "applications"."isCurrentRenter")`,
    );
    await queryRunner.query(
      `UPDATE "properties" SET "isActive" = false WHERE "availabilityStatus" = 'rented' AND "isActive"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_emails_recipient" ON "emails" ("recipient") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "passwordChangedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "saved_searches" ADD CONSTRAINT "FK_507a6228007bed5e89b3a291574" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "property_events" ADD CONSTRAINT "FK_f9f7216d6084e591c25d217c66a" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "property_events" ADD CONSTRAINT "FK_64fc76507c9b1b9be1cb10a80d2" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "inquiries" ADD CONSTRAINT "FK_3c90e8061b392ff6c388a52fed2" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "inquiries" DROP CONSTRAINT "FK_3c90e8061b392ff6c388a52fed2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "property_events" DROP CONSTRAINT "FK_64fc76507c9b1b9be1cb10a80d2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "property_events" DROP CONSTRAINT "FK_f9f7216d6084e591c25d217c66a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "saved_searches" DROP CONSTRAINT "FK_507a6228007bed5e89b3a291574"`,
    );
    await queryRunner.query(
      `ALTER TABLE "properties" DROP COLUMN "publishedAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "passwordChangedAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "properties" DROP COLUMN "blockReason"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3c90e8061b392ff6c388a52fed"`,
    );
    await queryRunner.query(`DROP TABLE "inquiries"`);
    await queryRunner.query(`DROP TYPE "public"."inquiries_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ce483e2ed6ce2171a8d38c4e15"`,
    );
    await queryRunner.query(`DROP TABLE "emails"`);
    await queryRunner.query(`DROP TYPE "public"."emails_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f9f7216d6084e591c25d217c66"`,
    );
    await queryRunner.query(`DROP TABLE "property_events"`);
    await queryRunner.query(`DROP TYPE "public"."property_events_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_507a6228007bed5e89b3a29157"`,
    );
    await queryRunner.query(`DROP TABLE "saved_searches"`);
    await queryRunner.query(`DROP TYPE "public"."saved_searches_page_enum"`);
  }
}
