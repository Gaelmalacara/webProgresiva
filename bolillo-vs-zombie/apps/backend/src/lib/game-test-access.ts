import type { AuthenticatedMedusaRequest, MedusaNextFunction, MedusaResponse } from "@medusajs/framework/http"
import type { ICustomerModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"

function allowlist(value?: string) {
  return new Set(value?.split(",").map((id) => id.trim()).filter(Boolean))
}

export function gameTestSettings(env = process.env) {
  const nodeEnv = env.NODE_ENV || "sin definir"
  const deployed = Boolean(env.RAILWAY_ENVIRONMENT_ID || env.RAILWAY_ENVIRONMENT_NAME)
    || (nodeEnv !== "development" && nodeEnv !== "test")
  return {
    environment: env.RAILWAY_ENVIRONMENT_NAME || nodeEnv,
    writesEnabled: env.GAME_TEST_WRITES_ENABLED === "true"
      && (!deployed || env.GAME_TEST_DEPLOYED_WRITES_ENABLED === "true"),
    admins: allowlist(env.GAME_TEST_ADMIN_IDS),
  }
}

export function authorizeGameTests(
  req: AuthenticatedMedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const actor = req.auth_context
  if (actor?.actor_type !== "user" || !actor.actor_id) {
    return next(new MedusaError(MedusaError.Types.UNAUTHORIZED, "Se requiere una sesión administrativa."))
  }
  if (!gameTestSettings().admins.has(actor.actor_id)) {
    return next(new MedusaError(MedusaError.Types.FORBIDDEN, "Este administrador no tiene acceso a Pruebas Game."))
  }
  next()
}

export async function getGameTestCustomer(req: AuthenticatedMedusaRequest, write = false) {
  const id = req.params.customer_id
  if (!id || !/^[\w-]{1,128}$/.test(id)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Identificador de cliente inválido.")
  }
  const settings = gameTestSettings()
  if (write && !settings.writesEnabled) {
    throw new MedusaError(MedusaError.Types.FORBIDDEN, "Las escrituras de prueba están deshabilitadas.")
  }
  const customers: ICustomerModuleService = req.scope.resolve(Modules.CUSTOMER)
  const customer = await customers.retrieveCustomer(id, {
    select: ["id", "email", "first_name", "last_name"],
  })
  return { customer, canWrite: settings.writesEnabled }
}
