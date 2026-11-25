import { getGameOverview } from "@lib/data/game"
import { Clock, User } from "@medusajs/icons"

const number = new Intl.NumberFormat("es-MX")
const descriptions = {
  empty: "El servicio de juego todavía no tiene un perfil disponible para esta cuenta.",
  expired: "Tu sesión de juego expiró. Cierra sesión y vuelve a entrar para consultar tus estadísticas.",
  connection: "No pudimos conectarnos al servicio de juego. Inténtalo de nuevo en unos minutos.",
  server: "El servicio de juego no pudo cargar tu resumen. Inténtalo de nuevo más tarde.",
}

function formatPlaytime(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60
  return hours ? `${number.format(hours)} h ${minutes} min ${remainder} s` : `${minutes} min ${remainder} s`
}

export default async function GameDashboard() {
  const result = await getGameOverview()

  if (result.status !== "ready") {
    return (
      <div role="status" className="rounded-base border border-store-line bg-store-bg p-4 text-store-muted">
        <p>{descriptions[result.status]}</p>
      </div>
    )
  }

  const { profile, characters } = result
  const unlocked = characters.filter((character) => character.unlocked)
  const equipped = characters.find((character) => character.code === profile.equipped_character)
  const stats = [
    { label: "Partidas jugadas", value: number.format(profile.total_runs), icon: "▦" },
    { label: "Zombis eliminados", value: number.format(profile.total_zombies_killed), icon: "☠" },
    { label: "Mejor partida", value: number.format(profile.best_run), icon: "★" },
    { label: "Tiempo jugado", value: formatPlaytime(profile.total_playtime_seconds), icon: <Clock /> },
  ]

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        {stats.map(({ label, value, icon }) => (
          <div key={label} className="min-w-0 border border-store-line border-t-store-accent bg-store-bg p-4">
            <div aria-hidden="true" className="mb-2 h-5 text-store-accent">{icon}</div>
            <dt className="text-sm text-store-muted">{label}</dt>
            <dd className="mt-1 break-words text-xl font-black tabular-nums sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      {profile.total_runs === 0 && <p className="text-sm text-store-muted">Todavía no has registrado partidas.</p>}

      <section aria-labelledby="game-characters-title" className="border border-store-line bg-store-bg p-4 sm:p-5">
        <h2 id="game-characters-title" className="text-lg font-bold">Personajes desbloqueados ({unlocked.length})</h2>
        <p className="mt-1 break-words text-sm text-store-muted">
          Personaje equipado · <span className="font-semibold text-store-text">{equipped?.name ?? profile.equipped_character ?? "Ninguno"}</span>
        </p>
        {unlocked.length ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {unlocked.map((character) => (
              <li key={character.code} className="flex min-w-0 gap-3 border border-store-line bg-store-surface p-3">
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center border border-store-line text-store-accent"><User /></span>
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-bold">{character.name}</p>
                  <p className="text-xs text-store-muted">{character.code}</p>
                  {character.code === profile.equipped_character && <p className="mt-1 text-xs font-semibold text-store-accent">Equipado</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-sm text-store-muted">Aún no hay personajes desbloqueados.</p>}
      </section>
    </div>
  )
}
