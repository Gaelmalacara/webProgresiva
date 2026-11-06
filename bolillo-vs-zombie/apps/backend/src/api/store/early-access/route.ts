import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { ANALYTICS_MODULE } from "../../../modules/analytics"
import type AnalyticsModuleService from "../../../modules/analytics/service"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const authContext = req.auth_context

  if (!authContext || authContext.actor_type !== "customer") {
    return res.status(401).json({ message: "Customer authentication required" })
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name", "last_name"],
    filters: { id: authContext.actor_id },
  })
  const customer = customers[0]

  if (!customer) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "The authenticated customer profile was not found"
    )
  }
  if (!customer.email) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "The authenticated customer profile has no email address"
    )
  }
  const analyticsService: AnalyticsModuleService = req.scope.resolve(
    ANALYTICS_MODULE
  )

  const result = await analyticsService.registerEarlyAccess({
    customer_id: customer.id,
    email: customer.email,
    first_name: customer.first_name ?? null,
    last_name: customer.last_name ?? null,
  })

  return res.status(result.created ? 201 : 200).json({
    registered: true,
    already_registered: !result.created,
  })
}
