"use server"

import { sdk } from "@lib/config"
import { FetchError } from "@medusajs/js-sdk"
import { HttpTypes } from "@medusajs/types"
import { getAuthHeaders } from "./cookies"

type PasswordState = { status: "accepted" | "updated" | "error"; message: string } | null

async function getAccountEmail() {
  const headers = await getAuthHeaders()
  if (!headers.authorization) return null

  const { customer } = await sdk.client.fetch<{ customer: HttpTypes.StoreCustomer }>(
    "/store/customers/me",
    { headers, query: { fields: "email" }, cache: "no-store" }
  )
  return customer?.email ?? null
}

export async function requestPasswordReset(_state: PasswordState): Promise<PasswordState> {
  try {
    const email = await getAccountEmail()
    if (!email) return { status: "error", message: "Vuelve a iniciar sesión para solicitar un código." }

    await sdk.auth.resetPassword("customer", "emailpass", { identifier: email })
    return {
      status: "accepted",
      message: "El servicio aceptó la solicitud. Si recibes un mensaje de restablecimiento, pega el código aquí.",
    }
  } catch (error) {
    return {
      status: "error",
      message: error instanceof FetchError && error.status === 401
        ? "Tu sesión expiró. Vuelve a iniciar sesión."
        : "No pudimos solicitar el código. Inténtalo de nuevo más tarde.",
    }
  }
}

export async function updatePassword(_state: PasswordState, form: FormData): Promise<PasswordState> {
  const token = form.get("token")
  const password = form.get("password")
  if (typeof password !== "string" || password.length < 8) {
    return { status: "error", message: "Escribe una contraseña de al menos 8 caracteres." }
  }
  if (password !== form.get("confirmation")) {
    return { status: "error", message: "Las contraseñas no coinciden." }
  }
  if (typeof token !== "string" || !token.trim() || token.length > 4096) {
    return { status: "error", message: "Ingresa un código de restablecimiento válido." }
  }

  try {
    const email = await getAccountEmail()
    if (!email) return { status: "error", message: "Tu sesión expiró. Vuelve a iniciar sesión." }

    // Medusa verifies the signature and consumes the one-use reset token.
    // Match its claimed identity to the profile open in the storefront.
    const claims = JSON.parse(Buffer.from(token.trim().split(".")[1] ?? "", "base64url").toString("utf8"))
    if (claims?.entity_id !== email) {
      return { status: "error", message: "Este código no corresponde a tu cuenta." }
    }
    await sdk.auth.updateProvider("customer", "emailpass", { password }, token.trim())
    return { status: "updated", message: "Tu contraseña se actualizó correctamente." }
  } catch (error) {
    return {
      status: "error",
      message: error instanceof SyntaxError || (error instanceof FetchError && (error.status ?? 500) < 500)
        ? "No se aceptó el código. Solicita uno nuevo y vuelve a intentarlo."
        : "No pudimos actualizar la contraseña. Inténtalo de nuevo más tarde.",
    }
  }
}
