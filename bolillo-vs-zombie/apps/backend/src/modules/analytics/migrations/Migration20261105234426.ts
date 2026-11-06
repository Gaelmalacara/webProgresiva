import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261105234426 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "early_access_registration" drop constraint if exists "early_access_registration_customer_id_unique";`);
    this.addSql(`create table if not exists "early_access_registration" ("id" text not null, "customer_id" text not null, "email" text not null, "first_name" text null, "last_name" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "early_access_registration_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_early_access_registration_customer_id_unique" ON "early_access_registration" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_early_access_registration_deleted_at" ON "early_access_registration" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "early_access_registration" cascade;`);
  }

}
