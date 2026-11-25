import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { gameTestSettings } from "../../../lib/game-test-access"

export function GET(_req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { environment, writesEnabled } = gameTestSettings()
  res.setHeader("Cache-Control", "no-store")
  res.json({ environment, writes_enabled: writesEnabled })
}
