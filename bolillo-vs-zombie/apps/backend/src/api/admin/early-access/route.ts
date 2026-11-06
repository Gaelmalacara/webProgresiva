import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ANALYTICS_MODULE } from "../../../modules/analytics"
import type AnalyticsModuleService from "../../../modules/analytics/service"

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

function parseInteger(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null
  }

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.query as Record<string, unknown>
  const limit =
    query.limit === undefined ? DEFAULT_LIMIT : parseInteger(query.limit)
  const offset =
    query.offset === undefined ? 0 : parseInteger(query.offset)

  if (
    limit === null ||
    limit < 1 ||
    limit > MAX_LIMIT ||
    offset === null
  ) {
    return res.status(400).json({
      message: `Provide a limit from 1 to ${MAX_LIMIT} and a non-negative offset`,
    })
  }

  const analyticsService: AnalyticsModuleService = req.scope.resolve(
    ANALYTICS_MODULE
  )
  const [registrations, count] =
    await analyticsService.listAndCountEarlyAccessRegistrations(
      {},
      {
        take: limit,
        skip: offset,
        order: { created_at: "DESC" },
      }
    )

  return res.json({ registrations, count, limit, offset })
}
