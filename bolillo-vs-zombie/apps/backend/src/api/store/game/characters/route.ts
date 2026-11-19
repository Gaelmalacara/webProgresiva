import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { gameCharactersWorkflow } from "../../../../workflows/game"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const { result } = await gameCharactersWorkflow(req.scope).run({
    input: { customer_id: req.auth_context.actor_id },
  })
  res.json(result)
}
