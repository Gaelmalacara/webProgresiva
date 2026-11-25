import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getGameTestCustomer } from "../../../../../lib/game-test-access"
import { grantTestCharacterWorkflow } from "../../../../../workflows/game-tests"
import type { PostEquipCharacterBody } from "../../../../store/game/validators"

export async function POST(req: AuthenticatedMedusaRequest<PostEquipCharacterBody>, res: MedusaResponse) {
  const { customer } = await getGameTestCustomer(req, true)
  const { result } = await grantTestCharacterWorkflow(req.scope).run({
    input: {
      customer_id: customer.id,
      character_code: req.validatedBody.character_code,
      admin_id: req.auth_context.actor_id,
    },
  })
  res.status(result.created ? 201 : 200).json(result)
}
