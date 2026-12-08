import { model } from "@medusajs/framework/utils"
import GameCharacter from "./game-character"

const GameRun = model
  .define("game_run", {
    id: model.id().primaryKey(),
    customer_id: model.text(),
    run_id: model.text(),
    character: model.belongsTo(() => GameCharacter),
    character_code: model.text(),
    zombies_killed: model.number(),
    coins_collected: model.number().nullable(),
    duration_seconds: model.number(),
  })
  .indexes([
    {
      on: ["customer_id", "run_id"],
      unique: true,
    },
  ])
  .checks([
    {
      name: "game_run_zombies_killed_nonnegative",
      expression: "zombies_killed >= 0",
    },
    {
      name: "game_run_coins_collected_nonnegative",
      expression: "coins_collected >= 0",
    },
    {
      name: "game_run_duration_seconds_nonnegative",
      expression: "duration_seconds >= 0",
    },
  ])

export default GameRun
