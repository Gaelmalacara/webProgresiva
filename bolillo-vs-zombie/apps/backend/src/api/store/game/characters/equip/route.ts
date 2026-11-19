import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { equipGameCharacterWorkflow } from "../../../../../workflows/game"
import type { PostEquipCharacterBody } from "../../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostEquipCharacterBody>,
  res: MedusaResponse
) {
  const { result } = await equipGameCharacterWorkflow(req.scope).run({
    input: { ...req.validatedBody, customer_id: req.auth_context.actor_id },
  })
  res.json(result)
}
