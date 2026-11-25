export type Customer = { id: string; email: string; first_name: string | null; last_name: string | null }

export type Results = {
  can_write: boolean
  profile: {
    total_runs: number
    total_zombies_killed: number
    best_run: number
    total_playtime_seconds: number
    equipped_character: string | null
    owned_characters: string[]
  }
  characters: { code: string; name: string; is_active: boolean; unlocked: boolean }[]
}

export type Run = { run_id: string; character_code: string; zombies_killed: number; duration_seconds: number }

const errors: Record<number, string> = {
  400: "Datos inválidos.",
  401: "La sesión administrativa expiró. Vuelve a iniciar sesión.",
  403: "Esta operación no está autorizada.",
  404: "No se encontró el cliente o el personaje activo.",
  409: "Ese UUID ya existe con datos distintos.",
}

export async function adminJson<T>(url: string, signal?: AbortSignal, body?: object) {
  try {
    const timeout = AbortSignal.timeout(12_000)
    const response = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      ...(body ? { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } } : {}),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      const detail = response.status < 500 && typeof data?.message === "string" ? data.message : ""
      throw new Error(`HTTP ${response.status}. ${errors[response.status] ?? "El servidor no pudo completar la operación."} ${detail}`.trim())
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("El servidor devolvió una respuesta inesperada.")
    }
    return { data: data as T, status: response.status }
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new Error("La solicitud agotó el tiempo de espera. Actualiza los resultados antes de repetirla.")
    }
    if (error instanceof TypeError && !signal?.aborted) {
      throw new Error("No se pudo conectar con Medusa. Comprueba la conexión y vuelve a intentarlo.")
    }
    throw error
  }
}

export const messages = (error: unknown) => error instanceof Error ? error.message : "Ocurrió un error inesperado."
