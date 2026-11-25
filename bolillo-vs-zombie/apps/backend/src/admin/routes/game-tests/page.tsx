import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Beaker } from "@medusajs/icons"
import { Button, Container, Heading, Input, Label, Text } from "@medusajs/ui"
import { useQuery } from "@tanstack/react-query"
import { useRef, useState } from "react"
import type { FormEvent } from "react"
import { adminJson, messages } from "./api"
import type { Customer, Results, Run } from "./api"

const api = "/admin/game-tests"
const number = new Intl.NumberFormat("es-MX")
const selectClass = "w-full rounded-md border border-ui-border-base bg-ui-bg-field p-2 text-sm"
const customerPageSize = 15

const customerName = ({ first_name, last_name, email }: Customer) =>
  [first_name, last_name].filter(Boolean).join(" ") || email

const focusPlayerLab = (panel: HTMLElement | null) => {
  panel?.focus()
}

const GameTestsPage = () => {
  const access = useQuery({
    queryKey: ["game-tests", "access"],
    queryFn: async ({ signal }) => {
      const { data } = await adminJson<{ environment: string; writes_enabled: boolean }>(api, signal)
      if (typeof data.environment !== "string" || typeof data.writes_enabled !== "boolean") {
        throw new Error("La respuesta de acceso es inesperada.")
      }
      return data
    },
    retry: false,
    gcTime: 0,
  })
  return (
    <div className="flex flex-col gap-4">
      <Container>
        <Heading>Pruebas Game</Heading>
        {access.isPending && <Text role="status">Verificando permisos…</Text>}
        {access.error && <Text className="text-ui-fg-error" role="alert">{messages(access.error)}</Text>}
        {access.isSuccess && (
          <>
            <Text className="mt-1 text-ui-fg-subtle">Entorno · {access.data.environment}</Text>
            <Text className="mt-2" weight="plus">
              {access.data.writes_enabled
                ? "Escrituras habilitadas para cualquier cliente. Las operaciones modifican sus datos reales del juego."
                : "Modo de solo lectura. Las escrituras de prueba están deshabilitadas."}
            </Text>
          </>
        )}
      </Container>
      {access.isSuccess && <PlayerSearch writesEnabled={access.data.writes_enabled} />}
    </div>
  )
}

function PlayerSearch({ writesEnabled }: { writesEnabled: boolean }) {
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [offset, setOffset] = useState(0)
  const [player, setPlayer] = useState<Customer | null>(null)
  const customers = useQuery({
    queryKey: ["game-tests", "customers", query, offset],
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({
        limit: String(customerPageSize),
        offset: String(offset),
        fields: "id,email,first_name,last_name",
      })
      if (query) params.set("q", query)
      const { data } = await adminJson<{ customers: Customer[]; count: number }>("/admin/customers?" + params, signal)
      if (!Array.isArray(data.customers) || typeof data.count !== "number") {
        throw new Error("La lista de clientes devolvió una respuesta inesperada.")
      }
      return data
    },
  })
  const searchCustomers = (event: FormEvent) => {
    event.preventDefault()
    const term = search.trim()
    if (term.length === 1) return
    if (term === query && offset === 0) void customers.refetch()
    else {
      setOffset(0)
      setQuery(term)
    }
  }

  return (
    <>
      {player && (
        <Container className="sticky top-2 z-10 break-words">
          <Text weight="plus">{customerName(player)}</Text>
          <Text size="small">{player.email}</Text>
          <Text size="xsmall" className="break-all text-ui-fg-subtle">{player.id}</Text>
        </Container>
      )}
      <Container>
        <Heading level="h2">Jugador</Heading>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={searchCustomers}>
          <div className="min-w-48 flex-1">
            <Label htmlFor="game-customer-search">Correo o nombre</Label>
            <Input id="game-customer-search" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={150} />
          </div>
          <Button type="submit" variant="secondary" disabled={search.trim().length === 1} isLoading={customers.isFetching}>Buscar</Button>
          {query && (
            <Button type="button" variant="secondary" onClick={() => {
              setSearch("")
              setQuery("")
              setOffset(0)
            }}>Ver todos</Button>
          )}
        </form>
        {customers.isPending && <Text className="mt-2" role="status">Cargando clientes…</Text>}
        {customers.error && <Text className="mt-2 text-ui-fg-error" role="alert">{messages(customers.error)}</Text>}
        {customers.data && (
          <div className="mt-3">
            {customers.data.customers.length ? (
              <>
                <div className="overflow-x-auto rounded-md border border-ui-border-base">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">Clientes disponibles para consultar en Pruebas Game</caption>
                    <thead className="bg-ui-bg-subtle">
                      <tr>
                        <th scope="col" className="px-3 py-2">Jugador</th>
                        <th scope="col" className="px-3 py-2 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.data.customers.map((customer) => {
                        const selected = customer.id === player?.id
                        return (
                          <tr key={customer.id} className="border-t border-ui-border-base">
                            <th scope="row" className="px-3 py-2 font-normal [overflow-wrap:anywhere]">
                              <span className="font-semibold">{customerName(customer)}</span>
                              <span className="block text-xs text-ui-fg-subtle">{customer.email}</span>
                            </th>
                            <td className="px-3 py-2 text-right">
                              <Button type="button" size="small" variant="secondary" className="whitespace-nowrap"
                                aria-label={`Gestionar a ${customerName(customer)} (${customer.email})`}
                                aria-pressed={selected}
                                onClick={() => setPlayer(customer)}
                              >
                                {selected ? "Seleccionado" : "Gestionar"}
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <Text size="small" className="text-ui-fg-subtle">
                    {offset + 1}–{offset + customers.data.customers.length} de {customers.data.count}
                  </Text>
                  <div className="flex gap-2">
                    <Button type="button" variant="secondary" size="small" disabled={offset === 0}
                      onClick={() => setOffset(Math.max(0, offset - customerPageSize))}>Anterior</Button>
                    <Button type="button" variant="secondary" size="small" disabled={offset + customerPageSize >= customers.data.count}
                      onClick={() => setOffset(offset + customerPageSize)}>Siguiente</Button>
                  </div>
                </div>
              </>
            ) : <Text>No se encontraron clientes.</Text>}
          </div>
        )}
      </Container>
      {player && (
        <section key={player.id} ref={focusPlayerLab} tabIndex={-1} aria-label={`Controles de ${customerName(player)}`} className="flex scroll-mt-32 flex-col gap-4">
          <PlayerLab player={player} writesEnabled={writesEnabled} />
        </section>
      )}
    </>
  )
}

function PlayerLab({ player, writesEnabled }: { player: Customer; writesEnabled: boolean }) {
  const base = `${api}/${encodeURIComponent(player.id)}`
  const results = useQuery({
    queryKey: ["game-tests", player.id, "results"],
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await adminJson<Results>(base, signal)
      if (typeof data.can_write !== "boolean" || !Array.isArray(data.characters) || !Array.isArray(data.profile?.owned_characters)) {
        throw new Error("El perfil devolvió una respuesta inesperada.")
      }
      return data
    },
  })
  const [skin, setSkin] = useState("")
  const [character, setCharacter] = useState("")
  const [kills, setKills] = useState("24")
  const [duration, setDuration] = useState("318")
  const [runId, setRunId] = useState(() => crypto.randomUUID())
  const [lastRun, setLastRun] = useState<Run | null>(null)
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean } | null>(null)
  const data = results.data
  const canWrite = writesEnabled && data?.can_write === true && !results.isError
  const available = data?.characters.filter((item) => item.is_active && item.unlocked) ?? []
  const selectedSkin = data?.characters.find((item) => item.code === skin)
  const unlockable = selectedSkin?.is_active && !selectedSkin.unlocked

  const submit = async (kind: "unlock" | "runs", payload: Run | { character_code: string }) => {
    if (!canWrite || busy.current) return
    const action = kind === "unlock" ? "desbloquear la skin" : "registrar o reenviar la partida"
    if (!window.confirm(`¿Confirmas ${action} para ${player.email}? Se modificarán los datos del juego si la operación es nueva.`)) return
    busy.current = true
    setPending(true)
    setFeedback(null)
    if ("run_id" in payload) setLastRun(payload)
    try {
      const { data: reply, status } = await adminJson<{ created: boolean }>(`${base}/${kind}`, undefined, payload)
      if (typeof reply.created !== "boolean") throw new Error("La operación devolvió una respuesta inesperada. Actualiza resultados.")
      const message = kind === "unlock"
        ? (reply.created ? "Skin desbloqueada." : "El jugador ya tenía esta skin.")
        : (reply.created ? "Partida registrada." : "Partida ya registrada. No se duplicaron las estadísticas.")
      setFeedback({ message: `${message} HTTP ${status}.` })
      if ("run_id" in payload && payload.run_id === runId) setRunId(crypto.randomUUID())
      await results.refetch()
    } catch (error) {
      setFeedback({ error: true, message: messages(error) })
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  const register = (event: FormEvent) => {
    event.preventDefault()
    if (!available.some((item) => item.code === character) || lastRun?.run_id === runId) return
    void submit("runs", { run_id: runId, character_code: character, zombies_killed: Number(kills), duration_seconds: Number(duration) })
  }

  const copyUuid = async (uuid: string) => {
    try {
      await navigator.clipboard.writeText(uuid)
      setFeedback({ message: "UUID copiado." })
    } catch {
      setFeedback({ error: true, message: "No se pudo acceder al portapapeles. Selecciona y copia el UUID." })
    }
  }

  return (
    <>
      {feedback && <Container role={feedback.error ? "alert" : "status"}><Text className={feedback.error ? "text-ui-fg-error" : undefined}>{feedback.message}</Text></Container>}
      {pending && <Container role="status">Enviando operación y actualizando resultados…</Container>}
      {results.isPending && <Container role="status">Cargando perfil Game…</Container>}
      {results.error && <Container role="alert" className="text-ui-fg-error">{messages(results.error)}</Container>}
      <div className="grid gap-4 xl:grid-cols-2">
        <Container>
          <Heading level="h2">Desbloqueo de skins</Heading>
          <form className="mt-3 grid gap-3" onSubmit={(event) => {
            event.preventDefault()
            if (unlockable) void submit("unlock", { character_code: skin })
          }}>
            <div>
              <Label htmlFor="game-skin">Personaje</Label>
              <select id="game-skin" className={selectClass} value={skin} onChange={(event) => setSkin(event.target.value)} disabled={!data || pending}>
                <option value="">Selecciona una skin</option>
                {data?.characters.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name} ({item.code}) · {item.is_active ? "Activo" : "Inactivo"} · {item.unlocked ? "Desbloqueado" : "Bloqueado"}
                  </option>
                ))}
              </select>
              {selectedSkin && (
                <Text size="small" className="mt-1 break-words text-ui-fg-subtle">
                  {selectedSkin.code} · {selectedSkin.is_active ? "Activo" : "Inactivo"} · {selectedSkin.unlocked ? "Desbloqueado" : "Bloqueado"}
                </Text>
              )}
            </div>
            <Button type="submit" className="justify-self-start" disabled={!canWrite || !unlockable || pending}>Desbloquear skin</Button>
          </form>
        </Container>
        <Container>
          <Heading level="h2">Registro de partidas</Heading>
          <form className="mt-3 grid gap-3" onSubmit={register}>
            <div>
              <Label htmlFor="game-run-character">Personaje usado</Label>
              <select id="game-run-character" className={selectClass} required value={character} onChange={(event) => setCharacter(event.target.value)} disabled={!canWrite || pending}>
                <option value="">Selecciona un personaje</option>
                {available.map((item) => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}
              </select>
              {data && !available.length && <Text size="small" className="text-ui-fg-subtle">El cliente aún no tiene personajes activos desbloqueados.</Text>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div><Label htmlFor="game-kills">Zombis eliminados</Label><Input id="game-kills" type="number" min={0} max={1000000} step={1} required value={canWrite ? kills : ""} disabled={!canWrite || pending} onChange={(e) => setKills(e.target.value)} /></div>
              <div><Label htmlFor="game-duration">Duración en segundos</Label><Input id="game-duration" type="number" min={0} max={86400} step={1} required value={canWrite ? duration : ""} disabled={!canWrite || pending} onChange={(e) => setDuration(e.target.value)} /></div>
            </div>
            <Text size="small">UUID nuevo · <code className="break-all">{runId}</code></Text>
            <Button type="button" className="justify-self-start" size="small" variant="secondary" onClick={() => void copyUuid(runId)}>Copiar UUID</Button>
            <Button type="submit" className="justify-self-start" disabled={!canWrite || !character || pending || lastRun?.run_id === runId}>Registrar partida de prueba</Button>
          </form>
          {lastRun && (
            <div className="mt-4 flex flex-col gap-2 border-t border-ui-border-base pt-3">
              <Text size="small">Último envío · <code className="break-all">{lastRun.run_id}</code></Text>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={() => void copyUuid(lastRun.run_id)}>Copiar UUID anterior</Button>
                <Button type="button" variant="secondary" disabled={!canWrite || pending} onClick={() => void submit("runs", lastRun)}>Reenviar misma partida</Button>
              </div>
            </div>
          )}
        </Container>
      </div>
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level="h2">Consulta de resultados</Heading>
          <Button variant="secondary" disabled={pending} isLoading={results.isFetching} onClick={() => void results.refetch()}>Actualizar resultados</Button>
        </div>
        {data && <PlayerStats data={data} />}
      </Container>
    </>
  )
}

function PlayerStats({ data }: { data: Results }) {
  const { profile, characters } = data
  const byCode = new Map(characters.map((character) => [character.code, character.name]))
  const stats = [
    ["Partidas", number.format(profile.total_runs)],
    ["Zombis eliminados", number.format(profile.total_zombies_killed)],
    ["Mejor partida", number.format(profile.best_run)],
    ["Tiempo total", `${number.format(profile.total_playtime_seconds)} s`],
  ]
  return (
    <>
      <dl className="my-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div className="rounded-md border border-ui-border-base bg-ui-bg-subtle p-3" key={label}>
            <dt className="text-sm text-ui-fg-subtle">{label}</dt>
            <dd className="mt-1 break-words text-xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <Text><strong>Equipado</strong> · {profile.equipped_character ? byCode.get(profile.equipped_character) ?? profile.equipped_character : "Ninguno"}</Text>
      <Text className="mt-2" weight="plus">Personajes desbloqueados ({profile.owned_characters.length})</Text>
      {profile.owned_characters.length ? (
        <ul className="mt-2 space-y-1 text-sm">
          {profile.owned_characters.map((code) => <li className="break-words" key={code}>{byCode.get(code) ?? code} <code>({code})</code></li>)}
        </ul>
      ) : <Text size="small">Sin personajes desbloqueados.</Text>}
    </>
  )
}

export const config = defineRouteConfig({ label: "Pruebas Game", rank: 9, icon: Beaker })
export default GameTestsPage
