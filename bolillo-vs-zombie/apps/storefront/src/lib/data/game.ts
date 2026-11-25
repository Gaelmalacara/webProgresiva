import "server-only"

import { sdk } from "@lib/config"
import { FetchError } from "@medusajs/js-sdk"
import { getAuthHeaders } from "./cookies"

type GameProfile = {
  total_runs: number
  total_zombies_killed: number
  best_run: number
  total_playtime_seconds: number
  equipped_character: string | null
  owned_characters: string[]
}

type GameCharacter = {
  code: string
  name: string
  description: string | null
  unlocked: boolean
  equipped: boolean
}

export async function getGameOverview() {
  const headers = await getAuthHeaders()
  if (!headers.authorization) return { status: "expired" } as const

  try {
    // Both endpoints can initialize the player's free character.
    const profile = await sdk.client.fetch<GameProfile | null>("/store/game/profile", {
      headers,
      cache: "no-store",
    })
    const catalog = await sdk.client.fetch<{ characters: GameCharacter[] } | null>(
      "/store/game/characters",
      { headers, cache: "no-store" }
    )
    if (!profile || !catalog) return { status: "empty" } as const
    if (!Array.isArray(catalog.characters)) return { status: "server" } as const

    return { status: "ready", profile, characters: catalog.characters } as const
  } catch (error) {
    if (error instanceof FetchError) {
      if (error.status === 401 || error.status === 403) return { status: "expired" } as const
      if (error.status === 404) return { status: "empty" } as const
      return { status: "server" } as const
    }
    return { status: error instanceof TypeError ? "connection" : "server" } as const
  }
}
