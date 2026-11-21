import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { recordGameRunWorkflow } from "../../../../workflows/game"
import type { PostGameRunBody } from "../validators"

export async function POST(
  req: AuthenticatedMedusaRequest<PostGameRunBody>,
  res: MedusaResponse
) {
  const { result } = await recordGameRunWorkflow(req.scope).run({
    input: { ...req.validatedBody, customer_id: req.auth_context.actor_id },
  })
  res.status(result.created ? 201 : 200).json(result)
}
