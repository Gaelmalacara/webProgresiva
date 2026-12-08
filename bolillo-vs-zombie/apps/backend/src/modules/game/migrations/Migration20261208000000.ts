import { Migration } from "@medusajs/framework/mikro-orm/migrations"
import { DEFAULT_CHARACTER_CODE, FREE_CHARACTERS } from "../free-characters"

export class Migration20261208000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql('alter table "game_run" add column if not exists "character_code" text;')
    this.addSql(`
      update "game_run" as run
         set "character_code" = character."code"
        from "game_character" as character
       where run."character_id" = character."id"
         and run."character_code" is null;
    `)
    this.addSql('alter table "game_run" alter column "character_code" set not null;')

    this.addSql(`
      update "game_character"
         set "is_default" = false, "updated_at" = now()
       where "is_default" and "deleted_at" is null
         and "code" <> '${DEFAULT_CHARACTER_CODE}';
    `)

    const values = FREE_CHARACTERS.map(({ code, name }) =>
      `('gchar_free_${code}_' || replace(gen_random_uuid()::text, '-', ''), '${code}', '${name}', '', '', true, ${code === DEFAULT_CHARACTER_CODE})`
    ).join(",\n")
    this.addSql(`
      insert into "game_character"
        ("id", "code", "name", "ability_name", "ability_description", "is_active", "is_default")
      values ${values}
      on conflict ("code") where "deleted_at" is null
      do update set
        "is_active" = excluded."is_active",
        "is_default" = excluded."is_default",
        "updated_at" = now()
      where "game_character"."is_active" is distinct from excluded."is_active"
         or "game_character"."is_default" is distinct from excluded."is_default";
    `)
  }

  override async down(): Promise<void> {
    // Keep catalog entries and their default flags because profiles may now reference them.
    this.addSql('alter table "game_run" drop column "character_code";')
  }
}
