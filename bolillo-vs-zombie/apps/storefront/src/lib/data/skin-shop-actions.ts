"use server"

import { sdk } from "@lib/config"
import { FetchError } from "@medusajs/js-sdk"
import { revalidatePath } from "next/cache"
import { getAuthHeaders } from "./cookies"

export async function claimSkin(characterCode: string) {
  const headers = await getAuthHeaders()
  if (!headers.authorization) {
    return { status: "signed-out" } as const
  }

  try {
    const { created } = await sdk.client.fetch<{ created: boolean }>(
      "/store/game/characters/claim",
      {
        method: "POST",
        body: { character_code: characterCode },
        headers,
        cache: "no-store",
      }
    )
    revalidatePath("/[countryCode]/store", "page")
    revalidatePath("/[countryCode]/account", "layout")
    return { status: created ? "claimed" : "owned" } as const
  } catch (error) {
    if (error instanceof FetchError && (error.status === 401 || error.status === 403)) {
      return { status: "signed-out" } as const
    }
    return { status: "error" } as const
  }
}
