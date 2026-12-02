"use client"

import { User } from "@medusajs/icons"
import type { GameCharacter } from "@lib/data/game"
import { claimSkin } from "@lib/data/skin-shop-actions"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useActionState } from "react"

const actionClass = "grid min-h-11 w-full place-items-center rounded-sm bg-store-accent px-3 py-2 text-center text-sm font-bold text-store-on-accent focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-store-accent disabled:opacity-60"

export default function SkinCard({
  character,
  signedIn,
}: {
  character: GameCharacter
  signedIn: boolean
}) {
  const [result, buy, pending] = useActionState(
    () => claimSkin(character.code),
    null
  )
  const owned = character.unlocked || result?.status === "claimed" || result?.status === "owned"

  return (
    <li className="flex min-w-0 flex-col border border-store-line bg-store-panel p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <span aria-hidden="true" className="grid size-12 place-items-center border border-store-line bg-store-bg text-store-accent">
          <User />
        </span>
        <span className="font-bold text-store-accent">Gratis</span>
      </div>
      <h2 className="break-words text-xl font-black">{character.name}</h2>
      {character.description && (
        <p className="mt-2 break-words text-sm leading-relaxed text-store-muted">{character.description}</p>
      )}
      <div className="mt-auto pt-5">
        {owned ? (
          <p role="status" className="grid min-h-11 place-items-center border border-store-line px-3 py-2 text-center text-sm font-bold text-store-accent">
            {result?.status === "claimed" ? "Compra completada · En tu inventario" : character.equipped ? "Equipado" : "En tu inventario"}
          </p>
        ) : !signedIn || result?.status === "signed-out" ? (
          <LocalizedClientLink href="/account" className={actionClass}>
            Inicia sesión para comprar
          </LocalizedClientLink>
        ) : (
          <form action={buy}>
            <button type="submit" disabled={pending} className={actionClass} aria-label={pending ? undefined : `Comprar gratis: ${character.name}`}>
              {pending ? "Procesando…" : "Comprar gratis"}
            </button>
            {result?.status === "error" && (
              <p role="alert" className="mt-2 text-sm text-store-text">No se pudo completar la compra. Inténtalo de nuevo.</p>
            )}
          </form>
        )}
      </div>
    </li>
  )
}
