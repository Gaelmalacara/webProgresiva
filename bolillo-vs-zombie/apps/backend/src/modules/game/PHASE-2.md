# API Game para Unity — fase 2

Las cuatro rutas usan las cuentas de clientes existentes de Medusa 2.21.2.
Enviar en cada solicitud:

```http
Authorization: Bearer <JWT del cliente>
x-publishable-api-key: <clave pública Store>
Content-Type: application/json
```

La autenticación acepta también sesiones de clientes. El ID del jugador se
obtiene exclusivamente de `req.auth_context.actor_id`. Los cuerpos JSON son
estrictos: se rechazan `customer_id`, `unlocked` y cualquier campo adicional.
No se añadió ningún sistema de cuentas, cola ni dependencia.

## POST /store/game/runs

Solicitud:

```json
{
  "run_id": "550e8400-e29b-41d4-a716-446655440000",
  "zombies_killed": 24,
  "duration_seconds": 318,
  "character_code": "example-free-character"
}
```

Respuesta `201` al crear, o `200` con `created: false` al repetir:

```json
{
  "created": true,
  "run": {
    "run_id": "550e8400-e29b-41d4-a716-446655440000",
    "character_code": "example-free-character",
    "zombies_killed": 24,
    "duration_seconds": 318
  }
}
```

El UUID se normaliza a minúsculas. Por cliente, un UUID aceptado conserva
siempre los datos de la primera partida, aunque un reintento válido cambie
sus cifras o su código de personaje. Los reintentos siguen pasando por Zod.
La restricción única de PostgreSQL protege también solicitudes concurrentes.
Dos clientes pueden usar el mismo UUID en sus propias partidas.

Límites inclusivos: eliminaciones enteras entre 0 y 1,000,000; duración entera
entre 0 y 86,400 segundos (24 horas); código de personaje de 1 a 100 caracteres
después de quitar espacios en los extremos. No se convierten strings a números.
Una partida nueva exige un personaje activo y desbloqueado.

## GET /store/game/profile

Ejemplo después de tres partidas:

```json
{
  "total_runs": 3,
  "total_zombies_killed": 79,
  "best_run": 37,
  "total_playtime_seconds": 850,
  "equipped_character": "example-free-character",
  "owned_characters": ["example-free-character"]
}
```

`best_run` es el mayor número de zombis eliminados en una partida. Sin partidas,
los cuatro valores numéricos son cero. Los totales incluyen todas las partidas
no borradas del jugador, sin truncarlas a la página predeterminada de Medusa.
Se asigna el personaje inicial mediante `assignDefaultCharacter`, sin duplicar
inventario ni reemplazar una selección existente.

## GET /store/game/characters

```json
{
  "characters": [
    {
      "code": "example-free-character",
      "name": "Personaje gratuito de ejemplo",
      "description": "Registro de ejemplo; reemplazar con el personaje definido por el equipo.",
      "ability_name": "Pendiente de definir",
      "ability_description": "La habilidad se definirá en el diseño del videojuego.",
      "unlocked": true,
      "equipped": true
    }
  ]
}
```

Incluye todos los personajes activos, ordenados por código. El servidor calcula
`unlocked` y `equipped` con el inventario y el perfil del cliente autenticado.

## POST /store/game/characters/equip

Solicitud:

```json
{ "character_code": "example-free-character" }
```

Respuesta `200`:

```json
{ "equipped_character": "example-free-character" }
```

El personaje debe existir, estar activo y pertenecer al cliente. Las cuatro
rutas aseguran la asignación gratuita antes de una operación nueva, por lo que
Unity puede registrar una primera partida sin consultar antes el perfil.

## Errores

- `400`: cuerpo inválido, personaje bloqueado o falta de clave pública Store.
- `401`: falta de autenticación de cliente o JWT inválido/expirado.
- `404`: personaje inexistente/inactivo, o falta de personaje inicial activo.

Se usa el manejador JSON de errores de Medusa. Por ejemplo:

```json
{
  "type": "invalid_data",
  "message": "Player does not own this character"
}
```

## Implementación

Archivos creados:

- `src/api/store/game/validators.ts`.
- `src/api/store/game/runs/route.ts`.
- `src/api/store/game/profile/route.ts`.
- `src/api/store/game/characters/route.ts`.
- `src/api/store/game/characters/equip/route.ts`.
- `src/workflows/game.ts`.
- `src/modules/game/scripts/verify-phase2.ts`.
- Este reporte.

Archivos modificados:

- `src/api/middlewares.ts`: autenticación y validación Zod de Game.
- `src/modules/game/service.ts`: operaciones por código, estadísticas y catálogo;
  inventario completo con `take: null` para evitar resultados truncados.

No se cambiaron modelos ni migraciones. Los workflows reutilizan el servicio
Game y los controladores solo obtienen la identidad, ejecutan el workflow y
devuelven la respuesta.

## Verificación local

Se utilizó PostgreSQL 16 de la fase 1.5, base `bolillo_game_phase15_test` en
`127.0.0.1:55432`. No se ejecutaron migraciones en esta fase.
El script monta los cargadores HTTP reales de Medusa y las rutas del proyecto
en un puerto local libre. No usa mocks: registra dos clientes mediante
`/auth/customer/emailpass/register` y `/store/customers`, inicia sesión mediante
`/auth/customer/emailpass` y utiliza sus JWT y una clave pública temporal.

Pruebas realizadas:

- Las cuatro rutas rechazan solicitudes sin autenticación.
- JWT inválido y ausencia de clave pública Store.
- Perfil nuevo con valores cero y personaje gratuito.
- Registro válido y reintento con cifras/personaje distintos y UUID en mayúsculas.
- Totales exactos con 22 partidas, superando la paginación predeterminada.
- Catálogo con estado de propiedad y exclusión de personajes inactivos.
- Equipamiento persistente, rechazo de personajes bloqueados e inactivos.
- Aislamiento entre dos clientes, incluyendo uso independiente del mismo UUID.
- UUID inválido, negativos, fracciones, tipos incorrectos, límites y campos extra.
- Cuatro solicitudes concurrentes: una creación y tres respuestas de la partida existente.

También se verifican typecheck, lint y espacios con Git. Para repetir con la
instancia local de pruebas iniciada y el seed de la fase 1.5 disponible:

```powershell
cd apps/backend
$env:DATABASE_URL = "postgres://game_test@127.0.0.1:55432/bolillo_game_phase15_test"
$env:NODE_ENV = "development"
npx.cmd --no-install medusa exec ./src/modules/game/scripts/verify-phase2.ts
npm.cmd run typecheck
npm.cmd run lint
```

El script comprueba el destino y conserva fixtures con identificadores nuevos
en cada ejecución. Cierra su servidor HTTP y sus recursos de sesión al terminar.
No se probaron clientes Unity, HTTPS desplegado ni autenticación mediante cookies
de navegador. La integración JWT y PostgreSQL sí se probó realmente en local.

La fase 2 prepara el inicio de la fase 3, sujeto a revisión del usuario.
El desbloqueo por compras queda pendiente y no forma parte de estos cambios.
