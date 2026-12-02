import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261202000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      alter table "game_run"
        add column "coins_collected" integer,
        add constraint "game_run_coins_collected_nonnegative"
          check ("coins_collected" >= 0);
    `)
  }

  override async down(): Promise<void> {
    this.addSql('alter table "game_run" drop column "coins_collected";')
  }
}
