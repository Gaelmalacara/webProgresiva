import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import path from "node:path"
import express from "express"
import { ApiLoader, expressLoader } from "@medusajs/framework/http"
import type { MedusaRequest } from "@medusajs/framework/http"
import type { ExecArgs, IApiKeyModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { GAME_MODULE } from ".."
import type GameModuleService from "../service"

// Real HTTP middleware, JWT registration/login and PostgreSQL. No mocks.
export default async function verifyPhase2({ container }: ExecArgs) {
  const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const target = new URL(config.projectConfig.databaseUrl!)
  assert.equal(target.hostname, "127.0.0.1")
  assert.equal(target.port, "55432")
  assert.equal(target.pathname, "/bolillo_game_phase15_test")
  const game: GameModuleService = container.resolve(GAME_MODULE)
  const keys: IApiKeyModuleService = container.resolve(Modules.API_KEY)
  const key = await keys.createApiKeys({
    title: "Phase 2 local verification",
    type: "publishable",
    created_by: "phase2-test",
  })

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
      path.join(
        path.dirname(require.resolve("@medusajs/medusa/package.json")),
        "dist/api"
      ),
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
  const base = `http://127.0.0.1:${address.port}`
  const request = async (
    url: string,
    token?: string,
    body?: object,
    publishable = true
  ) => {
    const response = await fetch(`${base}${url}`, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(publishable ? { "x-publishable-api-key": key.token } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    const data = await response.json()
    return { status: response.status, data }
  }
  const expectStatus = (
    actual: { status: number; data: unknown },
    expected: number
  ) => {
    assert.equal(actual.status, expected, JSON.stringify(actual.data))
  }
  const createPlayer = async () => {
    const credentials = {
      email: `phase2-${randomUUID()}@example.com`,
      password: `Test-${randomUUID()}!`,
    }
    const registration = await request(
      "/auth/customer/emailpass/register",
      undefined,
      credentials
    )
    expectStatus(registration, 200)
    const customer = await request(
      "/store/customers",
      registration.data.token,
      { email: credentials.email }
    )
    expectStatus(customer, 200)
    const login = await request(
      "/auth/customer/emailpass",
      undefined,
      credentials
    )
    expectStatus(login, 200)
    return {
      token: login.data.token as string,
      id: customer.data.customer.id as string,
    }
  }
  try {
    const a = await createPlayer()
    const b = await createPlayer()
    const freeCodes = ["jp", "bolilloman", "burritoman", "mariachi", "frijolito"]
    const assertFreeCatalog = async (token: string, equipped: string) => {
      const catalog = await request("/store/game/characters", token)
      expectStatus(catalog, 200)
      for (const code of freeCodes) {
        const entries = catalog.data.characters.filter((item: { code: string }) => item.code === code)
        assert.equal(entries.length, 1)
        assert.equal(entries[0].unlocked, true)
        assert.equal(entries[0].equipped, code === equipped)
        assert.deepEqual(Object.keys(entries[0]).sort(), [
          "ability_description", "ability_name", "code", "description", "equipped", "name", "unlocked",
        ])
      }
    }
    for (const url of ["/store/game/profile", "/store/game/characters"]) {
      expectStatus(await request(url), 401)
      expectStatus(await request(url, "invalid-token"), 401)
    }
    expectStatus(await request("/store/game/runs", undefined, {}), 401)
    expectStatus(
      await request("/store/game/characters/equip", undefined, {}),
      401
    )
    expectStatus(
      await request("/store/game/profile", a.token, undefined, false),
      400
    )
    await assertFreeCatalog(a.token, "jp")
    const initial = await request("/store/game/profile", a.token)
    expectStatus(initial, 200)
    assert.equal(initial.data.total_runs, 0)
    assert.equal(initial.data.total_zombies_killed, 0)
    assert.equal(initial.data.best_run, 0)
    assert.equal(initial.data.total_playtime_seconds, 0)
    const code = initial.data.equipped_character as string
    assert.equal(code, "jp")
    assert.ok(initial.data.owned_characters.includes(code))
    const run = {
      run_id: randomUUID(),
      zombies_killed: 24,
      duration_seconds: 318,
    }
    const first = await request("/store/game/runs", a.token, { ...run, character_code: "mariachi" })
    expectStatus(first, 201)
    assert.deepEqual(first.data, {
      created: true,
      run: { ...run, character_code: "mariachi", coins_collected: null },
    })
    const [stored] = await game.listGameRuns({ customer_id: a.id, run_id: run.run_id })
    assert.equal(stored.character_code, "mariachi")
    assert.equal((await request("/store/game/profile", a.token)).data.equipped_character, "jp")
    const repeat = await request("/store/game/runs", a.token, {
      ...run,
      run_id: run.run_id.toUpperCase(),
      zombies_killed: 999,
      character_code: "missing",
    })
    expectStatus(repeat, 200)
    assert.equal(repeat.data.created, false)
    assert.deepEqual(repeat.data.run, first.data.run)
    // More than Medusa's default list page, proving totals aren't truncated.
    const otherFreeCodes = freeCodes.filter((item) => item !== "mariachi")
    for (let index = 0; index < 21; index++) {
      const characterCode = otherFreeCodes[index]
      const result = await request("/store/game/runs", a.token, {
        ...run,
        run_id: randomUUID(),
        zombies_killed: 1,
        duration_seconds: 2,
        ...(characterCode ? { character_code: characterCode } : {}),
      })
      expectStatus(result, 201)
      assert.equal(result.data.run.character_code, characterCode ?? "jp")
    }
    const profile = await request("/store/game/profile", a.token)
    expectStatus(profile, 200)
    assert.equal(profile.data.total_runs, 22)
    assert.equal(profile.data.total_zombies_killed, 45)
    assert.equal(profile.data.best_run, 24)
    assert.equal(profile.data.total_playtime_seconds, 360)
    assert.equal(
      (await request("/store/game/profile", b.token)).data.total_runs,
      0
    )
    expectStatus(await request("/store/game/runs", b.token, run), 201)
    assert.equal(
      (await request("/store/game/profile", b.token)).data.total_runs,
      1
    )

    const locked = await game.createGameCharacters({
      code: `locked-${randomUUID()}`,
      name: "Locked test",
      ability_name: "Test",
      ability_description: "Test",
    })
    const inactive = await game.createGameCharacters({
      code: `inactive-${randomUUID()}`,
      name: "Inactive test",
      ability_name: "Test",
      ability_description: "Test",
      is_active: false,
    })
    const catalog = await request("/store/game/characters", a.token)
    expectStatus(catalog, 200)
    assert.equal(
      catalog.data.characters.find(
        (item: { code: string }) => item.code === locked.code
      ).unlocked,
      false
    )
    assert.equal(
      catalog.data.characters.some(
        (item: { code: string }) => item.code === inactive.code
      ),
      false
    )
    assert.equal(
      catalog.data.characters.find(
        (item: { code: string }) => item.code === code
      ).equipped,
      true
    )
    expectStatus(
      await request("/store/game/characters/equip", a.token, {
        character_code: locked.code,
      }),
      400
    )
    expectStatus(
      await request("/store/game/runs", a.token, {
        ...run,
        run_id: randomUUID(),
        character_code: locked.code,
      }),
      400
    )
    expectStatus(
      await request("/store/game/characters/equip", a.token, {
        character_code: inactive.code,
      }),
      404
    )
    expectStatus(
      await request("/store/game/runs", a.token, {
        ...run,
        run_id: randomUUID(),
        character_code: "missing",
      }),
      400
    )
    await game.unlockCharacter({
      customer_id: a.id,
      character_id: locked.id,
      unlock_source: "purchase",
      order_id: "verification-order",
    })
    const equipped = await request("/store/game/characters/equip", a.token, {
      character_code: locked.code,
    })
    expectStatus(equipped, 200)
    assert.equal(equipped.data.equipped_character, locked.code)
    await assertFreeCatalog(a.token, locked.code)
    assert.equal(
      (await request("/store/game/profile", a.token)).data.equipped_character,
      locked.code
    )
    expectStatus(
      await request("/store/game/characters/equip", b.token, {
        character_code: locked.code,
      }),
      400
    )

    for (const invalid of [
      { run_id: "bad-uuid" },
      { zombies_killed: -1 },
      { zombies_killed: 1.5 },
      { duration_seconds: -1 },
      { duration_seconds: 0.5 },
      { zombies_killed: "24" },
      { zombies_killed: 1_000_001 },
      { duration_seconds: 86_401 },
      { customer_id: b.id },
      { unlocked: true },
      { character_code: "" },
    ]) {
      expectStatus(
        await request("/store/game/runs", a.token, { ...run, ...invalid }),
        400
      )
    }
    expectStatus(
      await request("/store/game/characters/equip", a.token, {
        character_code: code,
        customer_id: b.id,
      }),
      400
    )
    // Concurrent retries must create one row and preserve the same response.
    const concurrentRun = { ...run, run_id: randomUUID() }
    const concurrent = await Promise.all(
      Array.from({ length: 4 }, () =>
        request("/store/game/runs", a.token, concurrentRun)
      )
    )
    assert.equal(
      concurrent.filter((response) => response.status === 201).length,
      1
    )
    assert.equal(
      concurrent.filter((response) => response.status === 200).length,
      3
    )
    for (const response of concurrent) {
      assert.equal(response.data.run.character_code, locked.code)
    }
    assert.equal(
      (await request("/store/game/profile", a.token)).data.total_runs,
      23
    )
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .info(
        "Phase 2 HTTP verification passed: real customer registration/login, JWT, publishable key, validation, run retries/concurrency, full statistics, catalog, equipment and customer isolation."
      )
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    )
    await shutdown()
  }
}
