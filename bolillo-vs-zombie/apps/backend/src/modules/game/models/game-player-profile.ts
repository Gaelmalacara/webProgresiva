import { model } from "@medusajs/framework/utils"
import GameCharacter from "./game-character"

const GamePlayerProfile = model
  .define("game_player_profile", {
    id: model.id().primaryKey(),
    customer_id: model.text().unique(),
    equipped_character: model.belongsTo(() => GameCharacter).nullable(),
  })

export default GamePlayerProfile
