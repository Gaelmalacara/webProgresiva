import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import path from "node:path"
import express from "express"
import { createUserAccountWorkflow } from "@medusajs/core-flows"
import { ApiLoader, expressLoader } from "@medusajs/framework/http"
import type { MedusaRequest } from "@medusajs/framework/http"
import type { ExecArgs, IApiKeyModuleService, IAuthModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { GAME_MODULE } from ".."
import type GameModuleService from "../service"

export default async function verifyAdminGameTests({ container, args }: ExecArgs) {
  const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const target = new URL(config.projectConfig.databaseUrl!)
  assert.ok(process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test")
  assert.equal(target.hostname, "127.0.0.1")
  assert.equal(target.port, "55482")
  const seeded = args.includes("seeded")
  assert.equal(target.pathname, seeded ? "/bolillo_game_seed_lab" : "/bolillo_game_admin_lab")
  const password = process.env.GAME_TEST_LOCAL_PASSWORD
  assert.ok(password && password.length >= 12, "Set a disposable password for the local fixtures.")

  const game: GameModuleService = container.resolve(GAME_MODULE)
  const auth: IAuthModuleService = container.resolve(Modules.AUTH)
  const keys: IApiKeyModuleService = container.resolve(Modules.API_KEY)
  const key = await keys.createApiKeys({ title: "Local Admin Game verification", type: "publishable", created_by: "game-tests-local" })
  const suffix = randomUUID()
  const defaultCharacters = await game.listGameCharacters({ is_default: true, is_active: true })
  if (seeded) {
    assert.deepEqual(defaultCharacters.map(({ code }) => code), ["example-free-character"])
  }
  if (!defaultCharacters.length) {
    await game.createGameCharacters({
      code: "local-admin-game-default", name: "Personaje inicial local",
      ability_name: "Prueba", ability_description: "Solo para la base aislada", is_default: true,
    })
  }
  const createCharacter = (label: string, active: boolean) => game.createGameCharacters({
    code: `${label}-${suffix}`, name: `Skin local ${label}`,
    ability_name: "Prueba", ability_description: "Solo para la base aislada",
    is_default: false, is_active: active,
  })
  const [active, locked] = seeded
    ? await game.listGameCharacters({
      code: ["example-test-skin-01", "example-test-skin-02"],
      is_active: true,
      is_default: false,
    }, { order: { code: "ASC" } })
    : await Promise.all([createCharacter("active", true), createCharacter("locked", true)])
  assert.ok(active && locked && active.code !== locked.code)
  const inactive = await createCharacter("inactive", false)

  const app = express()
  app.use((req, _res, next) => {
    const request = req as MedusaRequest
    request.scope = container.createScope() as MedusaRequest["scope"]
    next()
  })
  const { shutdown } = await expressLoader({ app, container })
  await new ApiLoader({
    app,
    container,
    sourceDir: [
      path.join(path.dirname(require.resolve("@medusajs/medusa/package.json")), "dist/api"),
      path.resolve("src/api"),
    ],
  }).load()
  const server = app.listen(0, "127.0.0.1")
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve)
    server.once("error", reject)
  })
  const address = server.address()
  assert.ok(address && typeof address !== "string")
  const request = async (url: string, code: number, token?: string, body?: object) => {
    const response = await fetch(`http://127.0.0.1:${address.port}${url}`, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "x-publishable-api-key": key.token,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const data = await response.json()
    assert.equal(response.status, code, `${url}: ${JSON.stringify(response.ok ? {} : data)}`)
    return data
  }
  const createAdmin = async (label: string) => {
    const credentials = { email: `${label}-${suffix}@example.com`, password }
    const registration = await auth.register("emailpass", { body: credentials })
    assert.ok(registration.success && registration.authIdentity)
    const { result } = await createUserAccountWorkflow(container).run({
      input: { authIdentityId: registration.authIdentity.id, userData: { email: credentials.email } },
    })
    const login = await request("/auth/user/emailpass", 200, undefined, credentials)
    return { id: result.id, email: credentials.email, token: login.token as string }
  }
  const createPlayer = async (label: string) => {
    const credentials = { email: `${label}-${suffix}@example.com`, password }
    const registration = await request("/auth/customer/emailpass/register", 200, undefined, credentials)
    const { customer } = await request("/store/customers", 200, registration.token, { email: credentials.email, first_name: label, last_name: "Local" })
    const login = await request("/auth/customer/emailpass", 200, undefined, credentials)
    return { id: customer.id as string, email: credentials.email, token: login.token as string }
  }

  try {
    const permitted = await createAdmin("game-lab-admin")
    const denied = await createAdmin("game-lab-denied")
    const player = await createPlayer("Fixture")
    const other = await createPlayer("Outside")
    const base = "/admin/game-tests"
    const profile = `${base}/${player.id}`
    const unlock = { character_code: active.code }
    const run = { run_id: randomUUID(), character_code: active.code, zombies_killed: 24, duration_seconds: 318 }
    process.env.GAME_TEST_ADMIN_IDS = permitted.id
    process.env.GAME_TEST_WRITES_ENABLED = "false"
    process.env.GAME_TEST_DEPLOYED_WRITES_ENABLED = "false"

    await request(base, 401)
    await request(profile, 401, player.token)
    await request(`${profile}/unlock`, 401, undefined, unlock)
    await request(`${profile}/unlock`, 401, player.token, unlock)
    await request(`${profile}/unlock`, 403, denied.token, unlock)
    await request(`${profile}/runs`, 403, denied.token, run)
    assert.equal((await request(base, 200, permitted.token)).writes_enabled, false)
    await request(`${profile}/unlock`, 403, permitted.token, unlock)
    await request(`${profile}/runs`, 403, permitted.token, run)
    const initial = await request(profile, 200, permitted.token)
    assert.equal(initial.profile.total_runs, 0)
    assert.equal(initial.profile.equipped_character, null)
    assert.deepEqual(initial.profile.owned_characters, [])
    assert.deepEqual(await game.listGamePlayerProfiles({ customer_id: player.id }), [])
    if (seeded) {
      const catalog = await request("/store/game/characters", 200, player.token)
      const unlockedCodes = catalog.characters
        .filter(({ unlocked }: { unlocked: boolean }) => unlocked)
        .map(({ code }: { code: string }) => code)
      assert.deepEqual(unlockedCodes, ["example-free-character"])
      for (const code of [active.code, locked.code]) {
        assert.equal(initial.characters.find((character: { code: string }) => character.code === code)?.unlocked, false)
      }
    }

    process.env.GAME_TEST_WRITES_ENABLED = "true"
    process.env.RAILWAY_ENVIRONMENT_NAME = "isolated-deployment-simulation"
    await request(`${profile}/unlock`, 403, permitted.token, unlock)
    process.env.GAME_TEST_DEPLOYED_WRITES_ENABLED = "true"
    assert.equal((await request(base, 200, permitted.token)).writes_enabled, true)
    const otherProfile = `${base}/${other.id}`
    assert.equal((await request(otherProfile, 200, permitted.token)).can_write, true)
    await request(`${otherProfile}/unlock`, 201, permitted.token, unlock)
    await request(`${otherProfile}/runs`, 201, permitted.token, run)
    assert.equal((await request(otherProfile, 200, permitted.token)).profile.total_runs, 1)
    assert.equal((await request(profile, 200, permitted.token)).profile.total_runs, 0)
    delete process.env.RAILWAY_ENVIRONMENT_NAME
    await request(`${base}/cus_nonexistent/unlock`, 404, permitted.token, unlock)
    await request(`${base}/cus_nonexistent/runs`, 404, permitted.token, run)
    await request(`${profile}/unlock`, 404, permitted.token, { character_code: "missing" })
    await request(`${profile}/unlock`, 404, permitted.token, { character_code: inactive.code })
    await request(`${profile}/runs`, 400, permitted.token, { ...run, character_code: locked.code })
    for (const invalid of [
      { zombies_killed: -1 }, { duration_seconds: -1 },
      { zombies_killed: 1_000_001 }, { duration_seconds: 86_401 },
      { zombies_killed: 1.5 }, { run_id: "invalid" },
    ]) {
      await request(`${profile}/runs`, 400, permitted.token, { ...run, ...invalid })
    }
    const granted = await request(`${profile}/unlock`, 201, permitted.token, unlock)
    assert.equal(granted.unlock_source, "reward")
    assert.equal((await request(`${profile}/unlock`, 200, permitted.token, unlock)).created, false)
    const inventory = await game.getPlayerInventory(player.id)
    assert.equal(inventory.length, seeded ? 2 : 1)
    assert.equal(inventory.find(({ character_id }) => character_id === active.id)?.order_id, null)
    assert.equal((await request(profile, 200, permitted.token)).characters.find(({ code }: { code: string }) => code === active.code).unlocked, true)
    assert.equal((await request(`${profile}/runs`, 201, permitted.token, run)).created, true)
    assert.equal((await request(`${profile}/runs`, 200, permitted.token, run)).created, false)
    await request(`${profile}/runs`, 409, permitted.token, { ...run, zombies_killed: 25 })
    const { profile: results } = await request(profile, 200, permitted.token)
    assert.equal(results.total_runs, 1)
    assert.equal(results.total_zombies_killed, 24)
    assert.equal(results.best_run, 24)
    assert.equal(results.total_playtime_seconds, 318)
    assert.deepEqual(results, await request("/store/game/profile", 200, player.token))
    if (seeded) {
      await request("/store/game/characters/equip", 200, player.token, { character_code: active.code })
      const equipped = await request(profile, 200, permitted.token)
      assert.equal(equipped.profile.equipped_character, active.code)
      assert.equal(equipped.characters.find(({ code }: { code: string }) => code === locked.code).unlocked, false)
    }
    const search = await request(`/admin/customers?q=${encodeURIComponent(player.email)}`, 200, permitted.token)
    assert.ok(search.customers.some(({ id }: { id: string }) => id === player.id))
    console.log(JSON.stringify({
      status: "passed", adminId: permitted.id, adminEmail: permitted.email,
      deniedEmail: denied.email, customerId: player.id, customerEmail: player.email, lockedCode: locked.code,
    }))
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await shutdown()
  }
}
