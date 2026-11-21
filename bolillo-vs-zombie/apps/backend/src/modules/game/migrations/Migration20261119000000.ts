import { Migration } from "@medusajs/framework/mikro-orm/migrations"
import { MedusaError } from "@medusajs/framework/utils"

export class Migration20261119000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      DO $game_access$
      DECLARE
        game_table text;
        api_role text;
        qualified_table text;
      BEGIN
        FOREACH game_table IN ARRAY ARRAY[
          'game_character', 'player_character', 'game_run', 'game_player_profile'
        ] LOOP
          qualified_table := format('%I.%I', current_schema(), game_table);
          EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', qualified_table);
          EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM PUBLIC', qualified_table);

          FOR api_role IN
            SELECT rolname FROM pg_roles
            WHERE rolname IN ('anon', 'authenticated', 'service_role')
          LOOP
            EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM %I', qualified_table, api_role);

            IF has_table_privilege(api_role, qualified_table, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
              OR has_any_column_privilege(api_role, qualified_table, 'SELECT, INSERT, UPDATE')
            THEN
              RAISE EXCEPTION 'Game table % still grants data access to %', qualified_table, api_role;
            END IF;
          END LOOP;
        END LOOP;
      END
      $game_access$;
    `)
  }

  override async down(): Promise<void> {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Game access protection cannot be reverted automatically"
    )
  }
}
