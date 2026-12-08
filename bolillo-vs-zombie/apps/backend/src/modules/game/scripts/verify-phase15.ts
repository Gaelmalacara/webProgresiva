import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { GAME_MODULE } from ".."
import type GameModuleService from "../service"

// This verification writes fixtures only to the isolated phase 1.5 database.
export default async function verifyPhase15({ container }: ExecArgs) {
  const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const target = new URL(config.projectConfig.databaseUrl!)
  assert.equal(target.hostname, "127.0.0.1")
  assert.equal(target.port, "55432")
  assert.equal(target.pathname, "/bolillo_game_phase15_test")

  const game: GameModuleService = container.resolve(GAME_MODULE)
  const suffix = randomUUID()
  const customerId = `phase15-${suffix}`
  const input = {
    code: `phase15-${suffix}`,
    name: "Phase 1.5 test character",
    ability_name: "Test ability",
    ability_description: "Local verification only",
    is_default: false,
  }
  const character = await game.createGameCharacters(input)
  assert.equal(character.description, null)
  assert.equal(character.product_variant_id, null)
  assert.equal(character.is_active, true)
  await assert.rejects(() => game.createGameCharacters(input))

  const ownership = {
    customer_id: customerId,
    character_id: character.id,
    unlock_source: "reward" as const,
  }
  assert.equal((await game.unlockCharacter(ownership)).created, true)
  assert.equal((await game.unlockCharacter(ownership)).created, false)
  await assert.rejects(() => game.createPlayerCharacters(ownership))
  assert.equal((await game.getPlayerInventory(customerId)).length, 1)

  const profile = await game.getOrCreatePlayerProfile(customerId)
  assert.equal(profile.equipped_character_id, null)
  assert.equal((await game.getOrCreatePlayerProfile(customerId)).id, profile.id)
  await assert.rejects(() => game.createGamePlayerProfiles({ customer_id: customerId }))
  assert.equal((await game.equipCharacter(customerId, character.id)).equipped_character_id, character.id)
  await assert.rejects(() => game.equipCharacter(`${customerId}-other`, character.id))

  const run = {
    customer_id: customerId,
    run_id: randomUUID(),
    character_id: character.id,
    character_code: character.code,
    zombies_killed: 12,
    duration_seconds: 60,
  }
  assert.equal((await game.recordGameRun(run)).created, true)
  assert.equal((await game.recordGameRun(run)).created, false)
  await assert.rejects(() => game.createGameRuns(run))
  await assert.rejects(() => game.createGameRuns({ ...run, run_id: randomUUID(), zombies_killed: -1 }))
  await assert.rejects(() => game.createGameRuns({ ...run, run_id: randomUUID(), duration_seconds: -1 }))
  await assert.rejects(() => game.recordGameRun({ ...run, run_id: "invalid" }))
  await assert.rejects(() => game.createPlayerCharacters({ ...ownership, character_id: "missing-character" }))
  await assert.rejects(() => game.createGamePlayerProfiles({ customer_id: `${customerId}-invalid`, equipped_character_id: "missing-character" }))
  await assert.rejects(() => game.createGameRuns({ ...run, run_id: randomUUID(), character_id: "missing-character" }))

  const defaultAssignment = await game.assignDefaultCharacter(customerId)
  assert.equal(defaultAssignment.profile.equipped_character_id, character.id)
  assert.equal(defaultAssignment.equipped, false)
  assert.equal((await game.assignDefaultCharacter(customerId)).created, false)
  const newPlayer = await game.assignDefaultCharacter(`${customerId}-new`)
  assert.equal(newPlayer.equipped, true)
  assert.equal(newPlayer.profile.equipped_character_id, newPlayer.player_character.character_id)
  await assert.rejects(() => game.createGameCharacters({ ...input, code: `${input.code}-second-default`, is_default: true }))

  container.resolve(ContainerRegistrationKeys.LOGGER).info(
    "Phase 1.5 passed: unique indexes, foreign keys, nullable fields, nonnegative checks, inventory, profiles, equipment, default assignment and idempotency."
  )
}
