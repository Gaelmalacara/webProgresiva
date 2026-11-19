import { ContainerRegistrationKeys, MathBN, OrderStatus } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { GAME_MODULE } from "../modules/game"
import type GameModuleService from "../modules/game/service"

type PurchaseInput = { orderId: string } | { paymentId: string }

const unlockPurchasedCharacters = createStep(
  "unlock-purchased-characters",
  async (input: PurchaseInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    let orderId: string | undefined

    if ("paymentId" in input) {
      if (!input.paymentId) return new StepResponse([])
      const { data: [payment] } = await query.graph({
        entity: "payment",
        fields: ["payment_collection_id"],
        filters: { id: input.paymentId },
      })
      if (!payment?.payment_collection_id) return new StepResponse([])

      const { data: links } = await query.graph({
        entity: "order_payment_collection",
        fields: ["order_id"],
        filters: { payment_collection_id: payment.payment_collection_id },
      })
      if (links.length !== 1) return new StepResponse([])
      orderId = links[0].order_id
    } else {
      orderId = input.orderId
    }
    if (!orderId) return new StepResponse([])

    const { data: [order] } = await query.graph({
      entity: "order",
      fields: [
        "id", "customer_id", "status", "is_draft_order", "currency_code", "total",
        "items.variant_id", "items.quantity",
        "payment_collections.currency_code", "payment_collections.captured_amount",
        "payment_collections.refunded_amount",
      ],
      filters: { id: orderId },
    })
    if (
      !order?.customer_id ||
      order.is_draft_order ||
      order.status === OrderStatus.DRAFT ||
      order.status === OrderStatus.CANCELED
    ) {
      return new StepResponse([])
    }

    const captured = (order.payment_collections ?? []).reduce((total, collection) => {
      if (!collection || collection.currency_code !== order.currency_code) return total
      const net = MathBN.sub(collection.captured_amount ?? 0, collection.refunded_amount ?? 0)
      return MathBN.add(total, net)
    }, MathBN.convert(0))
    if (order.total == null || !MathBN.gt(captured, 0) || !MathBN.gte(captured, order.total)) {
      return new StepResponse([])
    }

    const variantIds = new Set<string>()
    for (const item of order.items ?? []) {
      if (item?.variant_id && item.quantity > 0) variantIds.add(item.variant_id)
    }
    if (!variantIds.size) return new StepResponse([])

    const game: GameModuleService = container.resolve(GAME_MODULE)
    const characters = await game.listGameCharacters(
      { product_variant_id: [...variantIds], is_active: true, is_default: false },
      { take: null }
    )
    const unlocked: string[] = []
    for (const character of characters) {
      const result = await game.unlockCharacter({
        customer_id: order.customer_id,
        character_id: character.id,
        unlock_source: "purchase",
        order_id: order.id,
      })
      if (result.created) unlocked.push(character.id)
    }
    return new StepResponse(unlocked)
  }
)

export const unlockPurchasedCharactersWorkflow = createWorkflow(
  "unlock-purchased-characters",
  (input: PurchaseInput) =>
    new WorkflowResponse(unlockPurchasedCharacters(input))
)
