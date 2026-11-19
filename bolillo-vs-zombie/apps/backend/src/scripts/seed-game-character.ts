import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { GAME_MODULE } from "../modules/game"
import type GameModuleService from "../modules/game/service"

const EXAMPLE_CHARACTER = {
  code: "example-free-character",
  name: "Personaje gratuito de ejemplo",
  description: "Registro de ejemplo; reemplazar con el personaje definido por el equipo.",
  ability_name: "Pendiente de definir",
  ability_description: "La habilidad se definirá en el diseño del videojuego.",
  is_active: true,
  is_default: true,
  product_variant_id: null,
}

export default async function seedGameCharacter({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const gameService: GameModuleService = container.resolve(GAME_MODULE)
  const existing = await gameService.listGameCharacters({
    code: EXAMPLE_CHARACTER.code,
  })

  if (existing.length > 0) {
    logger.info("The example free game character already exists.")
    return
  }

  const defaults = await gameService.listGameCharacters({
    is_default: true,
  })
  if (defaults.length > 0) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "A default game character already exists; refusing to create a second one."
    )
  }

  await gameService.createGameCharacters(EXAMPLE_CHARACTER)
  logger.info(`Created example default character "${EXAMPLE_CHARACTER.code}".`)
}
