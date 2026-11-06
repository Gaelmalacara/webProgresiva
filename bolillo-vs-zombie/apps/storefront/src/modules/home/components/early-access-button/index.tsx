"use client"

import { registerForEarlyAccess } from "@lib/data/early-access"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useState, useTransition } from "react"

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
          className="group flex w-full max-w-lg items-center justify-between gap-3 bg-[#a8b38a] px-4 py-4 text-left text-xs font-black uppercase leading-5 tracking-wide text-[#10120e] transition hover:bg-[#bdc8a0] disabled:cursor-wait disabled:opacity-70 sm:inline-flex sm:w-auto sm:justify-start sm:gap-4 sm:px-6 sm:text-sm"
        >
          {isPending ? "REGISTRANDO..." : "REGISTRATE PARA EL ACCESO ANTICIPADO"}
          {!isPending && (
            <span className="shrink-0 text-lg transition-transform group-hover:translate-x-1">
              →
            </span>
          )}
        </button>
      ) : (
        <LocalizedClientLink
          href="/account?view=register"
          data-analytics-event="early_access_cta_click"
          className="group flex w-full max-w-lg items-center justify-between gap-3 bg-[#a8b38a] px-4 py-4 text-left text-xs font-black uppercase leading-5 tracking-wide text-[#10120e] transition hover:bg-[#bdc8a0] sm:inline-flex sm:w-auto sm:justify-start sm:gap-4 sm:px-6 sm:text-sm"
        >
          REGISTRATE PARA EL ACCESO ANTICIPADO
          <span className="shrink-0 text-lg transition-transform group-hover:translate-x-1">
            →
          </span>
        </LocalizedClientLink>
      )}

      {alert && (
        <div
          role={alert === "error" ? "alert" : "status"}
          aria-live="polite"
          className="fixed left-1/2 top-20 z-[60] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-start justify-between gap-3 border border-[#697154] bg-[#171b13] px-4 py-4 text-sm leading-5 text-[#f2f1e9] shadow-xl sm:items-center sm:px-5"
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
            className="shrink-0 text-[#b4bd8c] hover:text-white"
          >
            ×
          </button>
        </div>
      )}
    </>
  )
}
