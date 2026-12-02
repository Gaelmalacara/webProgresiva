import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { gameCharactersWorkflow } from "../../../workflows/game"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { result } = await gameCharactersWorkflow(req.scope).run({ input: {} })
  res.json(result)
}
