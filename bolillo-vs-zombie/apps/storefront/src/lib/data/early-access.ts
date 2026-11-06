"use server"

import { sdk } from "@lib/config"
import { retrieveCustomer } from "./customer"
import { getAuthHeaders } from "./cookies"

type EarlyAccessResponse = {
  registered: true
  already_registered: boolean
}

export async function registerForEarlyAccess(): Promise<
  "registered" | "already_registered" | "not_authenticated"
> {
  const customer = await retrieveCustomer()
  if (!customer) {
    return "not_authenticated"
  }

  const response = await sdk.client.fetch<EarlyAccessResponse>(
    "/store/early-access",
    {
      method: "POST",
      headers: await getAuthHeaders(),
    }
  )

  return response.already_registered ? "already_registered" : "registered"
}
