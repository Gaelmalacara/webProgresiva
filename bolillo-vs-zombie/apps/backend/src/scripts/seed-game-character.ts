import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { GAME_MODULE } from "../modules/game"
import type GameModuleService from "../modules/game/service"

const EXAMPLE_CHARACTER = {
  code: "example-free-character",
  name: "Personaje gratuito de ejemplo",
  description: "Registro de ejemplo; reemplazar con el personaje definido por el equipo.",
  ability_name: "Pendiente de definir",
  ability_description: "La habilidad se definirá en el diseño del videojuego.",
  is_active: true,
  is_default: true,
  product_variant_id: null,
}

const characters = [
  EXAMPLE_CHARACTER,
  ...["01", "02"].map((number) => ({
    code: `example-test-skin-${number}`,
    name: `Skin de prueba ${number}`,
    description: "Personaje de prueba para el laboratorio Game.",
    ability_name: "Sin habilidad de prueba",
    ability_description: "Entrada de catálogo para verificar desbloqueos y partidas.",
    is_active: true,
    is_default: false,
    product_variant_id: null,
  })),
]

function requireExpectedDatabase(databaseUrl?: string) {
  let target: URL
  try {
    target = new URL(databaseUrl ?? "")
  } catch {
    throw new Error("La URL de PostgreSQL no es válida.")
  }

  if (["host", "port", "database", "user"].some((key) => target.searchParams.has(key))) {
    throw new Error("La URL de PostgreSQL contiene parámetros que pueden sustituir el destino.")
  }
  const database = `${target.hostname}:${target.port || "5432"}${target.pathname}`
  if (!["postgres:", "postgresql:"].includes(target.protocol)
    || database !== process.env.GAME_SEED_EXPECTED_DB) {
    throw new Error("La base efectiva no coincide con GAME_SEED_EXPECTED_DB.")
  }

  if (!["127.0.0.1", "localhost", "[::1]"].includes(target.hostname)) {
    const ref = process.env.GAME_SEED_SUPABASE_PROJECT_REF ?? ""
    const direct = target.hostname === `db.${ref}.supabase.co`
    const pooler = target.hostname.endsWith(".pooler.supabase.com")
      && target.username.endsWith(`.${ref}`)
    if (!/^[a-z0-9]+$/.test(ref) || (!direct && !pooler)) {
      throw new Error("La conexión no corresponde a GAME_SEED_SUPABASE_PROJECT_REF.")
    }
  }

  return database
}

export default async function seedGameCharacter({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { projectConfig } = container.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const database = requireExpectedDatabase(projectConfig.databaseUrl)
  const gameService: GameModuleService = container.resolve(GAME_MODULE)
  const [existing, defaults] = await Promise.all([
    gameService.listGameCharacters({ code: characters.map(({ code }) => code) }),
    gameService.listGameCharacters({ is_default: true }),
  ])
  if (defaults.some(({ code }) => code !== EXAMPLE_CHARACTER.code)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Ya existe otro personaje inicial. El seed no modificará el catálogo."
    )
  }

  const byCode = new Map(existing.map((character) => [character.code, character]))
  for (const character of characters) {
    const saved = byCode.get(character.code)
    if (saved && (!saved.is_active || saved.is_default !== character.is_default)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `El estado de "${character.code}" no coincide con el plan. Revisa ese registro antes de ejecutar el seed.`
      )
    }
  }

  const missing = characters.filter(({ code }) => !byCode.has(code))
  logger.info(`Catálogo Game en ${database}. Existentes: ${existing.length}. Por crear: ${missing.map(({ code }) => code).join(", ") || "ninguno"}.`)
  if (process.env.GAME_SEED_APPLY !== "true" || !missing.length) return

  const created = await gameService.createGameCharacters(missing)
  logger.info(`Personajes creados: ${created.map(({ code }) => code).join(", ")}.`)
}
