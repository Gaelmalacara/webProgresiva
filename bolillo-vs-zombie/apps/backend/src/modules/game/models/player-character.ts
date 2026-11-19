import { model } from "@medusajs/framework/utils"
import GameCharacter from "./game-character"

const PlayerCharacter = model
  .define("player_character", {
    id: model.id().primaryKey(),
    customer_id: model.text(),
    character: model.belongsTo(() => GameCharacter),
    unlock_source: model.enum(["default", "purchase", "reward"]),
    order_id: model.text().nullable(),
  })
  .indexes([
    {
      on: ["customer_id", "character_id"],
      unique: true,
    },
  ])

export default PlayerCharacter
