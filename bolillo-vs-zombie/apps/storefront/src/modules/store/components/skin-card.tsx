"use client"

import { User } from "@medusajs/icons"
import type { GameCharacter } from "@lib/data/game"
import { claimSkin } from "@lib/data/skin-shop-actions"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useActionState } from "react"

const actionClass = "grid min-h-11 w-full place-items-center rounded-sm bg-store-accent px-3 py-2 text-center text-sm font-bold text-store-on-accent focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-store-accent disabled:opacity-60"

// The first frame of each sheet faces forward.
const sprites = new Map([
  ["jp", { path: "/images/jp-personaje.png", sheet: [301, 256], frame: [58, 115] }],
  ["bolilloman", { path: "/images/sprites/bolilloman.png", sheet: [335, 256], frame: [77, 108] }],
  ["burritoman", { path: "/images/sprites/burritoman.png", sheet: [353, 256], frame: [65, 102] }],
  ["mariachi", { path: "/images/sprites/jp-mariachi-sprite.png", sheet: [140, 128], frame: [34, 60] }],
  ["frijolito", { path: "/images/sprites/frijolito-front.png", sheet: [64, 64], frame: [64, 64] }],
])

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
  const sprite = sprites.get(character.code)

  return (
    <li className="flex min-w-0 flex-col border border-store-line bg-store-panel p-5 sm:p-6">
      <div className="mb-5 grid h-40 place-items-center border border-store-line bg-store-bg">
        {sprite ? (
          <span
            aria-hidden="true"
            className="h-28 bg-left-top bg-no-repeat [image-rendering:pixelated]"
            style={{
              aspectRatio: `${sprite.frame[0]} / ${sprite.frame[1]}`,
              backgroundImage: `url(${sprite.path})`,
              backgroundSize: `${sprite.sheet[0] / sprite.frame[0] * 100}% ${sprite.sheet[1] / sprite.frame[1] * 100}%`,
            }}
          />
        ) : (
          <span aria-hidden="true" className="text-store-accent">
            <User />
          </span>
        )}
      </div>
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 break-words text-xl font-black">{character.name}</h2>
        <span className="shrink-0 font-bold text-store-accent">Gratis</span>
      </div>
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
