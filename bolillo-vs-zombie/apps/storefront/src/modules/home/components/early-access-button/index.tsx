"use client"

import { registerForEarlyAccess } from "@lib/data/early-access"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useState, useTransition } from "react"
import { createPortal } from "react-dom"

type EarlyAccessButtonProps = {
  isAuthenticated: boolean
}

export default function EarlyAccessButton({
  isAuthenticated,
}: EarlyAccessButtonProps) {
  const [alert, setAlert] = useState<
    "registered" | "already_registered" | "error" | null
  >(null)
  const [isPending, startTransition] = useTransition()

  const handleRegister = () => {
    setAlert(null)
    startTransition(async () => {
      try {
        const result = await registerForEarlyAccess()
        if (result === "not_authenticated") {
          setAlert("error")
          return
        }

        setAlert(result)
      } catch (error) {
        console.error("Could not register customer for early access.", error)
        setAlert("error")
      }
    })
  }

  return (
    <>
      {isAuthenticated ? (
        <button
          type="button"
          onClick={handleRegister}
          disabled={isPending}
          data-analytics-event="early_access_cta_click"
          className="group flex w-full max-w-lg items-center justify-between gap-3 bg-store-accent px-4 py-4 text-left text-xs font-black uppercase leading-5 tracking-wide text-store-on-accent transition hover:bg-store-accent-hover disabled:cursor-wait disabled:opacity-70 sm:inline-flex sm:w-auto sm:justify-start sm:gap-4 sm:px-6 sm:text-sm"
        >
          {isPending ? "Registrando…" : "Haz el preregistro gratis"}
          {!isPending && (
            <span aria-hidden="true" className="shrink-0 text-lg motion-safe:transition-transform motion-safe:group-hover:translate-x-1">
              →
            </span>
          )}
        </button>
      ) : (
        <LocalizedClientLink
          href="/account?view=register"
          data-analytics-event="early_access_cta_click"
          className="group flex w-full max-w-lg items-center justify-between gap-3 bg-store-accent px-4 py-4 text-left text-xs font-black uppercase leading-5 tracking-wide text-store-on-accent transition hover:bg-store-accent-hover sm:inline-flex sm:w-auto sm:justify-start sm:gap-4 sm:px-6 sm:text-sm"
        >
          Haz el preregistro gratis
          <span aria-hidden="true" className="shrink-0 text-lg motion-safe:transition-transform motion-safe:group-hover:translate-x-1">
            →
          </span>
        </LocalizedClientLink>
      )}

      {alert && createPortal(
        <div
          role={alert === "error" ? "alert" : "status"}
          aria-live="polite"
          className="fixed left-1/2 top-20 z-[60] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-start justify-between gap-3 border border-store-field-line bg-store-surface px-4 py-4 text-sm leading-5 text-store-text shadow-xl sm:items-center sm:px-5"
        >
          <span>
            {alert === "registered" && "Tu acceso fue registrado."}
            {alert === "already_registered" &&
              "Tu acceso ya estaba registrado."}
            {alert === "error" &&
              "No se pudo registrar tu acceso. Inicia sesión e inténtalo de nuevo."}
          </span>
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setAlert(null)}
            className="shrink-0 text-store-accent hover:text-store-text"
          >
            ×
          </button>
        </div>,
        document.body
      )}
    </>
  )
}
