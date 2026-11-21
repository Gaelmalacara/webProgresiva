import { model } from "@medusajs/framework/utils"

const GameCharacter = model
  .define("game_character", {
    id: model.id().primaryKey(),
    code: model.text().unique(),
    name: model.text(),
    description: model.text().nullable(),
    ability_name: model.text(),
    ability_description: model.text(),
    is_active: model.boolean().default(true),
    is_default: model.boolean().default(false),
    product_variant_id: model.text().unique().nullable(),
  })
  .indexes([
    {
      on: ["is_default"],
      unique: true,
      where: { is_default: true },
    },
  ])

export default GameCharacter
