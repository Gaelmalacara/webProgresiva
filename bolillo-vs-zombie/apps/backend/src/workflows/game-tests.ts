import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { GAME_MODULE } from "../modules/game"
import type GameModuleService from "../modules/game/service"

type UnlockInput = { customer_id: string; character_code: string; admin_id: string }

const grantTestCharacter = createStep("grant-test-character", async (input: UnlockInput, { container }) => {
  const game: GameModuleService = container.resolve(GAME_MODULE)
  const [character] = await game.listGameCharacters({ code: input.character_code, is_active: true })
  if (!character) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe un personaje activo con ese código.")
  }

  const result = await game.unlockCharacter({
    customer_id: input.customer_id,
    character_id: character.id,
    unlock_source: "reward",
  })
  if (result.created) {
    container.resolve(ContainerRegistrationKeys.LOGGER).info(
      `[game-tests] unlock admin=${input.admin_id} customer=${input.customer_id} character=${character.code}`
    )
  }
  return new StepResponse({
    created: result.created,
    character_code: character.code,
    unlock_source: result.player_character.unlock_source,
  })
})

export const grantTestCharacterWorkflow = createWorkflow("grant-test-character", (input: UnlockInput) => {
  return new WorkflowResponse(grantTestCharacter(input))
})
