import assert from "node:assert/strict"
import { randomBytes, randomUUID } from "node:crypto"
import path from "node:path"
import { setTimeout } from "node:timers/promises"
import express from "express"
import { ApiLoader, expressLoader } from "@medusajs/framework/http"
import type { MedusaRequest } from "@medusajs/framework/http"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, OrderWorkflowEvents, PaymentEvents } from "@medusajs/framework/utils"
import { capturePaymentWorkflow } from "@medusajs/medusa/core-flows"
import unlockPurchasedCharacters from "../../../subscribers/unlock-purchased-characters"
import { GAME_MODULE } from ".."
import type GameModuleService from "../service"

const testDatabase = "postgresql://postgres@127.0.0.1:55432/bolillo_game_phase15_test"
assert.equal(process.env.DATABASE_URL, testDatabase, "Set DATABASE_URL to the local phase 3 test database")

// Local fixtures and Medusa's system provider. This does not charge a payment method.
export default async function verifyPhase3({ container }: ExecArgs) {
  const config = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  assert.equal(config.projectConfig.databaseUrl, testDatabase)

  const game: GameModuleService = container.resolve(GAME_MODULE)
  const keys = container.resolve(Modules.API_KEY)
  const products = container.resolve(Modules.PRODUCT)
  const orders = container.resolve(Modules.ORDER)
  const payments = container.resolve(Modules.PAYMENT)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const suffix = randomUUID()
  const key = await keys.createApiKeys({
    title: "Phase 3 local verification",
    type: "publishable",
    created_by: "phase3-test",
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

  async function request(route: string, token?: string, body?: object) {
    assert.ok(address && typeof address !== "string")
    const response = await fetch(`http://127.0.0.1:${address.port}${route}`, {
      method: body ? "POST" : "GET",
      headers: {
        "x-publishable-api-key": key.token,
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    assert.equal(response.status, 200, route)
    return response.json()
  }

  async function createCustomer(label: string) {
    const email = `phase3-${label}-${suffix}@example.com`
    const credentials = { email, password: randomBytes(24).toString("base64url") }
    const registration = await request("/auth/customer/emailpass/register", undefined, credentials)
    const { customer } = await request("/store/customers", registration.token, { email })
    const { token } = await request("/auth/customer/emailpass", undefined, credentials)
    return { id: customer.id as string, token: token as string }
  }

  async function createVariant(label: string) {
    const product = await products.createProducts({ title: `Phase 3 ${label} ${suffix}` })
    return products.createProductVariants({
      product_id: product.id,
      title: label,
      manage_inventory: false,
    })
  }

  const linkOrderPayment = (orderId: string, collectionId: string) =>
    link.create({
      [Modules.ORDER]: { order_id: orderId },
      [Modules.PAYMENT]: { payment_collection_id: collectionId },
    })

  async function makePurchase(variantIds: string[], customerId?: string, linkPayment = true) {
    const order = await orders.createOrders({
      customer_id: customerId,
      currency_code: "usd",
      items: variantIds.map((variant_id) => ({
        variant_id,
        title: "Phase 3 test item",
        quantity: 1,
        unit_price: 10,
      })),
    })
    const amount = variantIds.length * 10
    const collection = await payments.createPaymentCollections({ amount, currency_code: "usd" })
    if (linkPayment) await linkOrderPayment(order.id, collection.id)
    const session = await payments.createPaymentSession(collection.id, {
      amount,
      currency_code: "usd",
      provider_id: "pp_system_default",
      data: {},
    })
    const payment = await payments.authorizePaymentSession(session.id, {})
    assert.ok(payment)
    return { order, payment, collection }
  }

  const dispatch = (name: string, id: string) =>
    unlockPurchasedCharacters({ event: { name, data: { id } }, container, pluginOptions: {} })
  const inventory = (customer_id: string) =>
    game.listPlayerCharacters({ customer_id, unlock_source: "purchase" }, { take: null })

  try {
    const buyer = await createCustomer("buyer")
    const other = await createCustomer("other")
    const first = await createVariant("first")
    const second = await createVariant("second")
    const regular = await createVariant("regular")
    const characterData = {
      name: "Phase 3 test character",
      ability_name: "Test",
      ability_description: "Phase 3 local test",
    }
    const a = await game.createGameCharacters({
      ...characterData, code: `phase3-first-${suffix}`, product_variant_id: first.id,
    })
    const b = await game.createGameCharacters({
      ...characterData, code: `phase3-second-${suffix}`, product_variant_id: second.id,
    })
    await assert.rejects(() => game.createGameCharacters({
      ...characterData, code: `phase3-duplicate-${suffix}`, product_variant_id: first.id,
    }))

    const single = await makePurchase([first.id], buyer.id)
    await dispatch(OrderWorkflowEvents.PLACED, single.order.id)
    await dispatch(PaymentEvents.CAPTURED, single.payment.id)
    assert.equal((await inventory(buyer.id)).length, 0)

    const capture = (paymentId: string, amount?: number) =>
      capturePaymentWorkflow(container).run({ input: { payment_id: paymentId, amount } })
    await capture(single.payment.id, 5)
    await dispatch(PaymentEvents.CAPTURED, single.payment.id)
    assert.equal((await inventory(buyer.id)).length, 0)
    await capture(single.payment.id, 5)

    // The workflow emits payment.captured. Observe the loaded subscriber before replaying.
    for (let attempt = 0; attempt < 50 && !(await inventory(buyer.id)).length; attempt++) {
      await setTimeout(100)
    }
    const [owned] = await inventory(buyer.id)
    assert.equal(owned?.character_id, a.id)
    assert.equal(owned.order_id, single.order.id)
    await Promise.all([
      dispatch(PaymentEvents.CAPTURED, single.payment.id),
      dispatch(PaymentEvents.CAPTURED, single.payment.id),
    ])
    assert.equal((await inventory(buyer.id)).length, 1)

    const ordinary = await makePurchase([regular.id], other.id)
    await capture(ordinary.payment.id)
    await dispatch(PaymentEvents.CAPTURED, ordinary.payment.id)
    assert.equal((await inventory(other.id)).length, 0)

    const earlyCapture = await makePurchase([first.id], other.id, false)
    await capture(earlyCapture.payment.id)
    await dispatch(PaymentEvents.CAPTURED, earlyCapture.payment.id)
    assert.equal((await inventory(other.id)).length, 0)
    await linkOrderPayment(earlyCapture.order.id, earlyCapture.collection.id)
    await dispatch(OrderWorkflowEvents.PLACED, earlyCapture.order.id)
    assert.equal((await inventory(other.id))[0]?.order_id, earlyCapture.order.id)

    const guest = await makePurchase([second.id])
    assert.ok(!guest.order.customer_id)
    await capture(guest.payment.id)
    await dispatch(PaymentEvents.CAPTURED, guest.payment.id)
    assert.equal((await game.listPlayerCharacters({ character_id: b.id })).length, 0)

    const multiple = await makePurchase([first.id, second.id, first.id], buyer.id)
    await capture(multiple.payment.id)
    await dispatch(OrderWorkflowEvents.PLACED, multiple.order.id)
    const purchases = await inventory(buyer.id)
    assert.equal(purchases.length, 2)
    assert.equal(purchases.find((row) => row.character_id === a.id)?.id, owned.id)
    assert.equal(purchases.find((row) => row.character_id === b.id)?.order_id, multiple.order.id)

    const catalog = await request("/store/game/characters", buyer.token)
    for (const code of [a.code, b.code]) {
      assert.equal(catalog.characters.find((item: { code: string }) => item.code === code)?.unlocked, true)
    }
    const otherCatalog = await request("/store/game/characters", other.token)
    assert.equal(otherCatalog.characters.find((item: { code: string }) => item.code === b.code)?.unlocked, false)
    const equipped = await request("/store/game/characters/equip", buyer.token, { character_code: b.code })
    assert.equal(equipped.equipped_character, b.code)
    logger.info("Phase 3 verification passed using local PostgreSQL and Medusa's system payment provider.")
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
    await shutdown()
  }
}
