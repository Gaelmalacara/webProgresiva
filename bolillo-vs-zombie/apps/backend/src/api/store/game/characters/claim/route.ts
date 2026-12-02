import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { claimShopCharacterWorkflow } from "../../../../../workflows/game"
import type { PostEquipCharacterBody } from "../../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostEquipCharacterBody>,
  res: MedusaResponse
) {
  const { result } = await claimShopCharacterWorkflow(req.scope).run({
    input: {
      customer_id: req.auth_context.actor_id,
      character_code: req.validatedBody.character_code,
    },
  })
  res.status(result.created ? 201 : 200).json(result)
}
