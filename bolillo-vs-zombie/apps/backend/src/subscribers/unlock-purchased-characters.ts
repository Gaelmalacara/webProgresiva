import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { OrderWorkflowEvents, PaymentEvents } from "@medusajs/framework/utils"
import { unlockPurchasedCharactersWorkflow } from "../workflows/unlock-purchased-characters"

export default async function unlockPurchasedCharacters({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const id = event.data?.id
  if (!id) return

  // A provider can capture before the checkout has linked its order.
  // In that case order.placed gives us another chance to check the stored capture.
  const input = event.name === PaymentEvents.CAPTURED
    ? { paymentId: id }
    : { orderId: id }
  await unlockPurchasedCharactersWorkflow(container).run({ input })
}

export const config: SubscriberConfig = {
  event: [PaymentEvents.CAPTURED, OrderWorkflowEvents.PLACED],
}
