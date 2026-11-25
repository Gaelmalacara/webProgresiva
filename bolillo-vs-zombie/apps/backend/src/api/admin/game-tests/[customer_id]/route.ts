import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getGameTestCustomer } from "../../../../lib/game-test-access"
import { GAME_MODULE } from "../../../../modules/game"
import type GameModuleService from "../../../../modules/game/service"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { customer, canWrite } = await getGameTestCustomer(req)
  const game: GameModuleService = req.scope.resolve(GAME_MODULE)
  const [profile, characters] = await Promise.all([
    game.readPlayerGameProfile(customer.id),
    game.listGameCharacters({}, { take: null, order: { code: "ASC" } }),
  ])
  const owned = new Set(profile.owned_characters)
  res.setHeader("Cache-Control", "no-store")
  res.json({
    customer,
    can_write: canWrite,
    profile,
    characters: characters.map(({ code, name, is_active }) => ({
      code, name, is_active, unlocked: owned.has(code),
    })),
  })
}
