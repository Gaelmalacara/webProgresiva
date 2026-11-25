"use client"

import { requestPasswordReset, updatePassword } from "@lib/data/password"
import { useActionState, useState } from "react"

const inputClass = "mt-1 min-h-11 w-full rounded-base border border-store-field-line bg-store-field px-3 text-store-text"
const buttonClass = "inline-flex min-h-11 items-center rounded-base border border-store-line px-3 text-sm font-semibold hover:bg-store-hover disabled:opacity-60"

export default function ProfilePassword() {
  const [request, requestAction, requesting] = useActionState(requestPasswordReset, null)
  const [change, changeAction, changing] = useActionState(updatePassword, null)
  const [visible, setVisible] = useState(false)

  return (
    <details className="rounded-base border border-store-line bg-store-bg p-4" data-testid="account-password-editor">
      <summary className="min-h-11 cursor-pointer content-center font-semibold text-store-accent">Cambiar contraseña</summary>
      <p className="mt-2 text-sm leading-6 text-store-muted">
        Solicita un código para el correo de tu cuenta. Cuando lo recibas, ingrésalo junto con la nueva contraseña.
      </p>
      <form action={requestAction} className="mt-3">
        <button className={buttonClass} disabled={requesting || changing}>
          {requesting ? "Solicitando…" : "Solicitar código"}
        </button>
        {request && <p role={request.status === "error" ? "alert" : "status"} className={`mt-2 text-sm ${request.status === "error" ? "text-store-error" : "text-store-muted"}`}>{request.message}</p>}
      </form>
      <form action={changeAction} className="mt-5 grid gap-3 border-t border-store-line pt-4">
        <label className="block text-sm font-medium">
          Código de restablecimiento
          <input className={inputClass} name="token" type="password" autoComplete="off" maxLength={4096} required />
        </label>
        <label className="block text-sm font-medium">
          Nueva contraseña
          <input className={inputClass} name="password" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} required />
        </label>
        <label className="block text-sm font-medium">
          Confirmar contraseña
          <input className={inputClass} name="confirmation" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} required />
        </label>
        <button type="button" className={`justify-self-start ${buttonClass}`} onClick={() => setVisible(!visible)}>
          {visible ? "Ocultar contraseñas" : "Mostrar contraseñas"}
        </button>
        <button className="min-h-11 justify-self-start rounded-base bg-store-accent px-4 text-sm font-bold text-store-on-accent hover:bg-store-accent-hover disabled:opacity-60" disabled={changing || requesting}>
          {changing ? "Guardando…" : "Actualizar contraseña"}
        </button>
        {change && <p role={change.status === "error" ? "alert" : "status"} className={`text-sm ${change.status === "error" ? "text-store-error" : "text-store-accent"}`}>{change.message}</p>}
      </form>
    </details>
  )
}
