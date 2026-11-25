"use client"

import { XMark } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import OrderSummary from "@modules/order/components/order-summary"
import React from "react"

type OrderDetailsTemplateProps = {
  order: HttpTypes.StoreOrder
}

const OrderDetailsTemplate: React.FC<OrderDetailsTemplateProps> = ({
  order,
}) => {
  return (
    <div className="flex flex-col justify-center gap-y-4">
      <div className="flex gap-2 justify-between items-center">
        <h1 className="text-2xl-semi">Detalle de compra</h1>
        <LocalizedClientLink
          href="/account/orders"
          className="flex gap-2 items-center text-store-muted hover:text-store-accent"
          data-testid="back-to-overview-button"
        >
          <XMark /> Volver a mis compras
        </LocalizedClientLink>
      </div>
      <div
        className="flex flex-col gap-4 h-full w-full"
        data-testid="purchase-details-container"
      >
        <OrderDetails order={order} />
        <Items order={order} />
        <OrderSummary order={order} />
      </div>
    </div>
  )
}

export default OrderDetailsTemplate
