import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { freeCharacterCodes } from "./free-characters"
import GameCharacter from "./models/game-character"
import GamePlayerProfile from "./models/game-player-profile"
import GameRun from "./models/game-run"
import PlayerCharacter from "./models/player-character"

type UnlockSource = "default" | "purchase" | "reward"
const optionalRunCoins = z.int32().min(0).optional()

type RecordGameRunInput = {
  customer_id: string
  run_id: string
  character_id: string
  zombies_killed: number
  coins_collected?: number
  duration_seconds: number
}

class GameModuleService extends MedusaService({
  GameCharacter,
  PlayerCharacter,
  GameRun,
  GamePlayerProfile,
}) {
  async recordGameRun(input: RecordGameRunInput) {
    if (
      !input.customer_id ||
      !input.character_id ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        input.run_id
      ) ||
      !Number.isSafeInteger(input.zombies_killed) ||
      input.zombies_killed < 0 ||
      !optionalRunCoins.safeParse(input.coins_collected).success ||
      !Number.isSafeInteger(input.duration_seconds) ||
      input.duration_seconds < 0
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Invalid game run data"
      )
    }

    const existing = await this.findGameRun(input.customer_id, input.run_id)
    if (existing) {
      return { run: existing, created: false }
    }

    const character = await this.getActiveCharacter(input.character_id)
    if (!character) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Active game character not found"
      )
    }

    if (!await this.isCharacterUnlocked(input.customer_id, character)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Player does not own the character used in this run"
      )
    }

    try {
      const run = await this.createGameRuns({
        ...input,
        character_code: character.code,
        coins_collected: input.coins_collected ?? null,
      })
      return { run, created: true }
    } catch (error) {
      const duplicate = await this.findGameRun(input.customer_id, input.run_id)
      if (duplicate) {
        return { run: duplicate, created: false }
      }

      throw error
    }
  }

  async unlockCharacter(input: {
    customer_id: string
    character_id: string
    unlock_source: UnlockSource
    order_id?: string | null
  }) {
    if (!input.customer_id || !input.character_id) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Customer and character IDs are required"
      )
    }

    const character = await this.getActiveCharacter(input.character_id)
    if (!character) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Active game character not found"
      )
    }

    const existing = await this.findPlayerCharacter(
      input.customer_id,
      input.character_id
    )
    if (existing) {
      return { player_character: existing, created: false }
    }

    try {
      const playerCharacter = await this.createPlayerCharacters({
        customer_id: input.customer_id,
        character_id: input.character_id,
        unlock_source: input.unlock_source,
        order_id: input.order_id ?? null,
      })
      return { player_character: playerCharacter, created: true }
    } catch (error) {
      const duplicate = await this.findPlayerCharacter(
        input.customer_id,
        input.character_id
      )
      if (duplicate) {
        return { player_character: duplicate, created: false }
      }

      throw error
    }
  }

  async getPlayerInventory(customerId: string) {
    return this.listPlayerCharacters(
      { customer_id: customerId },
      { take: null }
    )
  }

  async recordPlayerRun(input: {
    customer_id: string
    run_id: string
    character_code?: string
    zombies_killed: number
    coins_collected?: number
    duration_seconds: number
  }) {
    // An accepted UUID always returns the original run, even if its character
    // has since been disabled or a retry contains a different character code.
    const existing = await this.findGameRun(input.customer_id, input.run_id)
    if (existing) {
      return { run: existing, created: false }
    }
    const character = input.character_code === undefined
      ? await this.getCharacterForRunFallback(input.customer_id)
      : await this.getActiveCharacterByCode(
        input.character_code,
        MedusaError.Types.INVALID_DATA
      )
    return this.recordGameRun({
      customer_id: input.customer_id,
      run_id: input.run_id,
      character_id: character.id,
      zombies_killed: input.zombies_killed,
      coins_collected: input.coins_collected,
      duration_seconds: input.duration_seconds,
    })
  }

  private async getCharacterForRunFallback(customerId: string) {
    const profile = await this.findPlayerProfile(customerId)
    if (profile?.equipped_character_id) {
      const equipped = await this.getActiveCharacter(profile.equipped_character_id)
      if (equipped && await this.isCharacterUnlocked(customerId, equipped)) {
        return equipped
      }
    }
    return this.getDefaultCharacter()
  }

  async getPlayerGameProfile(customerId: string) {
    const { profile } = await this.assignDefaultCharacter(customerId)
    return this.readPlayerGameProfile(customerId, profile.equipped_character_id)
  }

  async readPlayerGameProfile(
    customerId: string,
    equippedCharacterId?: string | null
  ) {
    const equippedId = equippedCharacterId === undefined
      ? (await this.findPlayerProfile(customerId))?.equipped_character_id
      : equippedCharacterId
    const [runs, inventory] = await Promise.all([
      this.listGameRuns({ customer_id: customerId }, { take: null }),
      this.getPlayerInventory(customerId),
    ])
    const characterIds = [
      ...new Set([
        ...inventory.map((item) => item.character_id),
        ...(equippedId ? [equippedId] : []),
      ]),
    ]
    const [characters, freeCharacters] = await Promise.all([
      characterIds.length ? this.listGameCharacters(
        { id: characterIds },
        { take: null }
      ) : [],
      this.listGameCharacters(
        { code: [...freeCharacterCodes], is_active: true },
        { take: null }
      ),
    ])
    const codes = new Map(
      characters.map((character) => [character.id, character.code] as const)
    )
    return {
      total_runs: runs.length,
      total_zombies_killed: runs.reduce(
        (sum, run) => sum + run.zombies_killed,
        0
      ),
      best_run: runs.reduce(
        (best, run) => Math.max(best, run.zombies_killed),
        0
      ),
      best_coins_collected: runs.reduce<number | null>(
        (best, run) => run.coins_collected == null
          ? best
          : Math.max(best ?? 0, run.coins_collected),
        null
      ),
      total_playtime_seconds: runs.reduce(
        (sum, run) => sum + run.duration_seconds,
        0
      ),
      equipped_character: equippedId
        ? (codes.get(equippedId) ?? null)
        : null,
      owned_characters: [...new Set([
        ...inventory.map((item) => codes.get(item.character_id))
          .filter((code): code is string => Boolean(code)),
        ...freeCharacters.map(({ code }) => code),
      ])],
    }
  }

  async getPlayerCharacterCatalog(customerId?: string) {
    const profile = customerId
      ? (await this.assignDefaultCharacter(customerId)).profile
      : null
    const [characters, inventory] = await Promise.all([
      this.listGameCharacters(
        { is_active: true },
        { take: null, order: { code: "ASC" } }
      ),
      customerId ? this.getPlayerInventory(customerId) : [],
    ])
    const owned = new Set(inventory.map((item) => item.character_id))
    return {
      characters: characters.map((character) => ({
        code: character.code,
        name: character.name,
        description: character.description,
        ability_name: character.ability_name,
        ability_description: character.ability_description,
        unlocked: Boolean(customerId)
          && (freeCharacterCodes.has(character.code) || owned.has(character.id)),
        equipped: profile?.equipped_character_id === character.id,
      })),
    }
  }

  async claimShopCharacter(customerId: string, characterCode: string) {
    await this.assignDefaultCharacter(customerId)
    const character = await this.getActiveCharacterByCode(characterCode)
    const { created } = await this.unlockCharacter({
      customer_id: customerId,
      character_id: character.id,
      unlock_source: "reward",
    })
    return { character_code: character.code, created }
  }

  async equipPlayerCharacter(customerId: string, characterCode: string) {
    await this.assignDefaultCharacter(customerId)
    const character = await this.getActiveCharacterByCode(characterCode)
    await this.equipCharacter(customerId, character.id)
    return { equipped_character: character.code }
  }

  private async getActiveCharacterByCode(
    code: string,
    errorType: string = MedusaError.Types.NOT_FOUND
  ) {
    const [character] = await this.listGameCharacters({ code, is_active: true })
    if (!character) {
      throw new MedusaError(
        errorType,
        "Active game character not found"
      )
    }
    return character
  }

  async getOrCreatePlayerProfile(customerId: string) {
    if (!customerId) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Customer ID is required"
      )
    }

    const existing = await this.findPlayerProfile(customerId)
    if (existing) {
      return existing
    }

    try {
      return await this.createGamePlayerProfiles({
        customer_id: customerId,
        equipped_character_id: null,
      })
    } catch (error) {
      const duplicate = await this.findPlayerProfile(customerId)
      if (duplicate) {
        return duplicate
      }

      throw error
    }
  }

  async equipCharacter(customerId: string, characterId: string) {
    const character = await this.getActiveCharacter(characterId)
    if (!character) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Active game character not found"
      )
    }

    if (!await this.isCharacterUnlocked(customerId, character)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Player does not own this character"
      )
    }

    const profile = await this.getOrCreatePlayerProfile(customerId)
    if (profile.equipped_character_id === characterId) {
      return profile
    }

    return this.updateGamePlayerProfiles({
      id: profile.id,
      equipped_character_id: characterId,
    })
  }

  async assignDefaultCharacter(customerId: string) {
    const character = await this.getDefaultCharacter()
    const unlocked = await this.unlockCharacter({
      customer_id: customerId,
      character_id: character.id,
      unlock_source: "default",
    })
    const profile = await this.getOrCreatePlayerProfile(customerId)

    if (profile.equipped_character_id) {
      return { ...unlocked, profile, equipped: false }
    }

    const [updatedProfile] = await this.updateGamePlayerProfiles({
      selector: { id: profile.id, equipped_character_id: null },
      data: { equipped_character_id: character.id },
    })

    return {
      ...unlocked,
      profile: updatedProfile ?? await this.retrieveGamePlayerProfile(profile.id),
      equipped: Boolean(updatedProfile),
    }
  }

  private async getDefaultCharacter() {
    const defaults = await this.listGameCharacters({
      is_active: true,
      is_default: true,
    })

    if (defaults.length !== 1) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "Exactly one active default game character must be configured"
      )
    }

    return defaults[0]
  }

  private async isCharacterUnlocked(
    customerId: string,
    character: { id: string; code: string }
  ) {
    return freeCharacterCodes.has(character.code)
      || Boolean(await this.findPlayerCharacter(customerId, character.id))
  }

  private async getActiveCharacter(characterId: string) {
    const characters = await this.listGameCharacters({
      id: characterId,
      is_active: true,
    })
    return characters[0]
  }

  private async findGameRun(customerId: string, runId: string) {
    const runs = await this.listGameRuns({
      customer_id: customerId,
      run_id: runId,
    })
    return runs[0]
  }

  private async findPlayerCharacter(customerId: string, characterId: string) {
    const playerCharacters = await this.listPlayerCharacters({
      customer_id: customerId,
      character_id: characterId,
    })
    return playerCharacters[0]
  }

  private async findPlayerProfile(customerId: string) {
    const profiles = await this.listGamePlayerProfiles({
      customer_id: customerId,
    })
    return profiles[0]
  }
}

export default GameModuleService
