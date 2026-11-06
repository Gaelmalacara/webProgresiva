import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChartBar } from "@medusajs/icons"
import { useEffect, useState } from "react"

type Registration = {
  id: string
  customer_id: string
  email: string
  first_name: string | null
  last_name: string | null
  created_at: string
}

type RegistrationPage = {
  registrations: Registration[]
  count: number
  limit: number
  offset: number
}

const PAGE_SIZE = 20

const EarlyAccessPage = () => {
  const [offset, setOffset] = useState(0)
  const [data, setData] = useState<RegistrationPage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    const loadRegistrations = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/admin/early-access?limit=${PAGE_SIZE}&offset=${offset}`,
          {
            credentials: "include",
            signal: controller.signal,
          }
        )

        if (!response.ok) {
          throw new Error(
            `No se pudieron cargar los registros (HTTP ${response.status}).`
          )
        }

        setData((await response.json()) as RegistrationPage)
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Ocurrió un error inesperado al cargar los registros."
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadRegistrations()
    return () => controller.abort()
  }, [offset])

  return (
    <div className="flex flex-col gap-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Acceso anticipado</h1>
        <p className="text-ui-fg-subtle">
          Perfiles que solicitaron acceso, ordenados del más reciente.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-300 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      {isLoading ? (
        <p>Cargando registros...</p>
      ) : error ? null : data?.registrations.length ? (
        <>
          <div className="overflow-x-auto rounded-lg border border-ui-border-base">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-ui-bg-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Fecha</th>
                  <th className="px-4 py-3 font-semibold">Nombre</th>
                  <th className="px-4 py-3 font-semibold">Correo</th>
                  <th className="px-4 py-3 font-semibold">ID del perfil</th>
                </tr>
              </thead>
              <tbody>
                {data.registrations.map((registration) => (
                  <tr
                    key={registration.id}
                    className="border-t border-ui-border-base"
                  >
                    <td className="px-4 py-3">
                      {new Date(registration.created_at).toLocaleString(
                        "es-MX"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {[registration.first_name, registration.last_name]
                        .filter(Boolean)
                        .join(" ") || "Sin nombre"}
                    </td>
                    <td className="px-4 py-3">{registration.email}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {registration.customer_id}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="text-ui-fg-subtle">
              {data.count === 0
                ? "0 registros"
                : `${offset + 1}–${Math.min(
                    offset + data.registrations.length,
                    data.count
                  )} de ${data.count}`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-md border border-ui-border-base px-3 py-2 disabled:opacity-50"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                Anterior
              </button>
              <button
                type="button"
                className="rounded-md border border-ui-border-base px-3 py-2 disabled:opacity-50"
                disabled={offset + PAGE_SIZE >= data.count}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      ) : (
        <p className="text-ui-fg-subtle">
          Todavía no hay registros de acceso anticipado.
        </p>
      )}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Acceso anticipado",
  rank: 8,
  icon: ChartBar,
})

export default EarlyAccessPage
