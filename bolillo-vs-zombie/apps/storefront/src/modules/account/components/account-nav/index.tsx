"use client"

import { ArrowLeft, ArrowRightOnRectangle } from "@medusajs/icons"
import { signout } from "@lib/data/customer"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useParams, usePathname } from "next/navigation"

const accountLinks = [
  { href: "/account", label: "Resumen", testId: "overview-link" },
  { href: "/account/profile", label: "Perfil", testId: "profile-link" },
  { href: "/account/orders", label: "Compras", testId: "orders-link" },
]

export default function AccountNav() {
  const route = usePathname()
  const { countryCode } = useParams<{ countryCode: string }>()

  return (
    <nav aria-label="Mi cuenta" data-testid="account-nav">
      <LocalizedClientLink href="/" className="inline-flex min-h-11 items-center gap-2 border border-store-line px-3 text-sm font-semibold text-store-accent hover:bg-store-hover">
        <ArrowLeft aria-hidden="true" />
        Volver al inicio
      </LocalizedClientLink>
      <ul className="my-4 flex flex-wrap gap-2 small:flex-col small:items-start">
        {accountLinks.map(({ href, label, testId }) => {
          const active = route === `/${countryCode}${href}`
          return (
            <li key={href}>
              <LocalizedClientLink
                href={href}
                prefetch={href === "/account" ? false : undefined}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center border px-3 text-sm hover:text-store-accent ${active ? "border-store-line bg-store-bg font-bold" : "border-transparent text-store-muted"}`}
                data-testid={testId}
              >
                {label}
              </LocalizedClientLink>
            </li>
          )
        })}
      </ul>
      <form action={signout.bind(null, countryCode)}>
        <button
          type="submit"
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#a02232] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#861929] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-store-accent"
          data-testid="logout-button"
        >
          <ArrowRightOnRectangle aria-hidden="true" />
          Cerrar sesión
        </button>
      </form>
    </nav>
  )
}
