# Módulo Game

El módulo almacena el catálogo de personajes, los personajes desbloqueados por
cliente, las partidas y el perfil del personaje equipado. Los IDs de clientes,
pedidos y variantes de producto se guardan como texto porque pertenecen a otros
módulos de Medusa.

## Inicializar personaje de ejemplo

Después de aplicar la migración del módulo en un entorno de pruebas, crea el
personaje gratuito de ejemplo con:

```powershell
cd apps/backend
npx medusa exec ./src/scripts/seed-game-character.ts
```

El script se puede repetir: solo crea el ejemplo si no existe un personaje con
ese código ni otro personaje predeterminado. Sustituye sus datos por los del
personaje aprobado por el equipo antes de usarlo fuera de pruebas.

## Asignar el personaje gratuito a un cliente

Al implementar la API autenticada en una fase posterior, resuelve `GAME_MODULE`
y llama a `assignDefaultCharacter` con el ID del cliente autenticado de Medusa
(`auth_context.actor_id`). No aceptes el ID del cliente desde el cuerpo de la
petición. El servicio desbloquea el personaje predeterminado, crea un perfil si
hace falta y lo equipa solo si el jugador todavía no tiene uno equipado.
Repetir la llamada no duplica el inventario ni reemplaza la selección existente.

La llamada desde la futura ruta sería:

```ts
const gameService: GameModuleService = req.scope.resolve(GAME_MODULE)
await gameService.assignDefaultCharacter(req.auth_context.actor_id)
```

Antes de generar o aplicar la migración, configura `DATABASE_URL` para apuntar
a una base desechable de pruebas, no a la base de producción de Supabase:

```powershell
cd apps/backend
npx medusa db:generate game
npx medusa db:migrate
```

Antes de desplegar, comprueba que la base de pruebas contiene las tablas
`game_character`, `player_character`, `game_run` y `game_player_profile`, junto
con los índices únicos y las restricciones de valores no negativos de `game_run`.
