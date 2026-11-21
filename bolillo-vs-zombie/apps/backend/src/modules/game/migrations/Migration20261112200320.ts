  import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261112200320 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "player_character" drop constraint if exists "player_character_customer_id_character_id_unique";`);
    this.addSql(`alter table if exists "game_run" drop constraint if exists "game_run_customer_id_run_id_unique";`);
    this.addSql(`alter table if exists "game_player_profile" drop constraint if exists "game_player_profile_customer_id_unique";`);
    this.addSql(`alter table if exists "game_character" drop constraint if exists "game_character_is_default_unique";`);
    this.addSql(`alter table if exists "game_character" drop constraint if exists "game_character_product_variant_id_unique";`);
    this.addSql(`alter table if exists "game_character" drop constraint if exists "game_character_code_unique";`);
    this.addSql(`create table if not exists "game_character" ("id" text not null, "code" text not null, "name" text not null, "description" text null, "ability_name" text not null, "ability_description" text not null, "is_active" boolean not null default true, "is_default" boolean not null default false, "product_variant_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "game_character_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_game_character_code_unique" ON "game_character" ("code") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_game_character_product_variant_id_unique" ON "game_character" ("product_variant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_game_character_deleted_at" ON "game_character" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_game_character_is_default_unique" ON "game_character" ("is_default") WHERE is_default IS TRUE AND deleted_at IS NULL;`);

    this.addSql(`create table if not exists "game_player_profile" ("id" text not null, "customer_id" text not null, "equipped_character_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "game_player_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_game_player_profile_customer_id_unique" ON "game_player_profile" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_game_player_profile_equipped_character_id" ON "game_player_profile" ("equipped_character_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_game_player_profile_deleted_at" ON "game_player_profile" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "game_run" ("id" text not null, "customer_id" text not null, "run_id" text not null, "character_id" text not null, "zombies_killed" integer not null, "duration_seconds" integer not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "game_run_pkey" primary key ("id"), constraint game_run_zombies_killed_nonnegative check (zombies_killed >= 0), constraint game_run_duration_seconds_nonnegative check (duration_seconds >= 0));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_game_run_character_id" ON "game_run" ("character_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_game_run_deleted_at" ON "game_run" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_game_run_customer_id_run_id_unique" ON "game_run" ("customer_id", "run_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "player_character" ("id" text not null, "customer_id" text not null, "character_id" text not null, "unlock_source" text check ("unlock_source" in ('default', 'purchase', 'reward')) not null, "order_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "player_character_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_player_character_character_id" ON "player_character" ("character_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_player_character_deleted_at" ON "player_character" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_player_character_customer_id_character_id_unique" ON "player_character" ("customer_id", "character_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "game_player_profile" add constraint "game_player_profile_equipped_character_id_foreign" foreign key ("equipped_character_id") references "game_character" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table if exists "game_run" add constraint "game_run_character_id_foreign" foreign key ("character_id") references "game_character" ("id") on update cascade;`);

    this.addSql(`alter table if exists "player_character" add constraint "player_character_character_id_foreign" foreign key ("character_id") references "game_character" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "game_player_profile" drop constraint if exists "game_player_profile_equipped_character_id_foreign";`);

    this.addSql(`alter table if exists "game_run" drop constraint if exists "game_run_character_id_foreign";`);

    this.addSql(`alter table if exists "player_character" drop constraint if exists "player_character_character_id_foreign";`);

    this.addSql(`drop table if exists "game_character" cascade;`);

    this.addSql(`drop table if exists "game_player_profile" cascade;`);

    this.addSql(`drop table if exists "game_run" cascade;`);

    this.addSql(`drop table if exists "player_character" cascade;`);
  }

}
