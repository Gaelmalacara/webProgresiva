import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { getGameTestCustomer } from "../../../../../lib/game-test-access"
import { GAME_MODULE } from "../../../../../modules/game"
import type GameModuleService from "../../../../../modules/game/service"
import { recordGameRunWorkflow } from "../../../../../workflows/game"
import type { PostGameRunBody } from "../../../../store/game/validators"

export async function POST(req: AuthenticatedMedusaRequest<PostGameRunBody>, res: MedusaResponse) {
  const { customer } = await getGameTestCustomer(req, true)
  const body = req.validatedBody
  const game: GameModuleService = req.scope.resolve(GAME_MODULE)
  const [existing] = await game.listGameRuns({ customer_id: customer.id, run_id: body.run_id })

  if (!existing) {
    const [character] = await game.listGameCharacters({ code: body.character_code, is_active: true })
    if (!character) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe un personaje activo con ese código.")
    }
    const [ownership] = await game.listPlayerCharacters({
      customer_id: customer.id,
      character_id: character.id,
    })
    if (!ownership) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "El jugador no tiene desbloqueado ese personaje.")
    }
  }

  const { result } = await recordGameRunWorkflow(req.scope).run({
    input: { ...body, customer_id: customer.id },
  })
  const { run } = result
  if (run.character_code !== body.character_code
    || run.zombies_killed !== body.zombies_killed
    || run.duration_seconds !== body.duration_seconds) {
    throw new MedusaError(MedusaError.Types.CONFLICT, "Ese UUID ya corresponde a una partida con otros datos.")
  }
  if (result.created) {
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).info(
      `[game-tests] run admin=${req.auth_context.actor_id} customer=${customer.id} run=${run.run_id}`
    )
  }
  res.status(result.created ? 201 : 200).json(result)
}
