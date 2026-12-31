import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSavedPropertiesAndIndexes1798705760315 implements MigrationInterface {
  name = 'AddSavedPropertiesAndIndexes1798705760315';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "saved_properties" ("userId" uuid NOT NULL, "propertyId" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5e65004c205bb2d9db671b4ef39" PRIMARY KEY ("userId", "propertyId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bc0fde5fa627d3eb2c562e7826" ON "saved_properties" ("propertyId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_47b8bfd9c3165b8a53cd0c58df" ON "properties" ("ownerId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a64def9710dc0f9469a7c100ee" ON "applications" ("propertyId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_909867e55cc94e350ae38383cb" ON "applications" ("applicantId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "saved_properties" ADD CONSTRAINT "FK_001f67aab6d64d4b08ecb7b2bdf" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "saved_properties" ADD CONSTRAINT "FK_bc0fde5fa627d3eb2c562e7826e" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "saved_properties" DROP CONSTRAINT "FK_bc0fde5fa627d3eb2c562e7826e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "saved_properties" DROP CONSTRAINT "FK_001f67aab6d64d4b08ecb7b2bdf"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_909867e55cc94e350ae38383cb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a64def9710dc0f9469a7c100ee"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_47b8bfd9c3165b8a53cd0c58df"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bc0fde5fa627d3eb2c562e7826"`,
    );
    await queryRunner.query(`DROP TABLE "saved_properties"`);
  }
}
