import { Metadata } from "next"

import Overview from "@modules/account/components/overview"
import { notFound } from "next/navigation"
import { retrieveCustomer } from "@lib/data/customer"
import { listOrders } from "@lib/data/orders"

export const metadata: Metadata = {
  title: "Mi cuenta",
  description: "Consulta tus estadísticas de juego, personajes y compras recientes.",
}

export default async function OverviewTemplate() {
  const [customer, orders] = await Promise.all([
    retrieveCustomer().catch(() => null),
    listOrders().catch(() => null),
  ])

  if (!customer) {
    notFound()
  }

  return <Overview customer={customer} orders={orders} />
}
