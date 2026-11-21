# Verificación de fase 1.5

Fecha: 12 de noviembre de 2026.

## Revisión

Se revisaron los cuatro modelos, `service.ts`, `index.ts`, el README del
módulo, `src/scripts/seed-game-character.ts` y el registro en
`medusa-config.ts`. Las dependencias instaladas son Medusa 2.21.2.
No fue necesario modificar modelos, servicios ni configuración.

Las relaciones internas `belongsTo` generan tres claves foráneas hacia
`game_character`. El personaje equipado es opcional; también son opcionales
la descripción, la variante de producto y el pedido del desbloqueo.
Los identificadores externos se mantienen como texto.

## Migración y base de pruebas

Se generó `migrations/Migration20261112200320.ts` mediante
`npx.cmd --no-install medusa db:generate game`.
Su método `up` solo afecta las cuatro tablas Game y sus restricciones.
El método `down` generado por Medusa elimina esas tablas; no se ejecutó.

PostgreSQL 16 está instalado localmente. Docker no se encontró en PATH ni
en su ubicación habitual. Se inicializó una instancia independiente:

- Datos: `C:\Proyectos\Integradora2\.tmp-game-phase15\pgdata`.
- Dirección: `127.0.0.1:55432`.
- Base: `bolillo_game_phase15_test`.
- Usuario local de pruebas: `game_test`.
- Autenticación local trust, únicamente para esta instancia de pruebas.

Antes de migrar se consultaron `current_database()`, `current_user`,
`inet_server_addr()` e `inet_server_port()` para confirmar el destino.
Se ejecutó `db:migrate --skip-scripts`: aplicó las migraciones pendientes de
Medusa, Analytics y Game y sincronizó enlaces e índices de búsqueda en la
base vacía. Se omitió la carga de datos de tienda de `initial-data-seed.ts`.
No se modificaron archivos de Analytics ni se utilizó producción.

## Resultados

Las cuatro tablas existen: `game_character`, `player_character`, `game_run`
y `game_player_profile`. Se inspeccionaron sus 17 índices en `pg_indexes`.
Se comprobó mediante los servicios reales que se rechazan duplicados de:

- `game_character.code`.
- `player_character(customer_id, character_id)`.
- `game_run(customer_id, run_id)`.
- `game_player_profile.customer_id`.

Los índices únicos se aplican a registros con `deleted_at IS NULL`, según
el patrón de borrado lógico de Medusa. El índice de personaje predeterminado
impide tener más de uno sin borrar lógicamente.

El script `scripts/verify-phase15.ts` también verificó campos nulos,
valores predeterminados, las tres claves foráneas, ambas restricciones de
valores no negativos, inventario, equipamiento con propiedad, UUID inválido,
asignación gratuita y repetición de operaciones sin duplicados.
El seed de ejemplo y la verificación finalizaron correctamente.

Pasaron `npm.cmd run typecheck`, `npm.cmd run lint` y `git diff --check`.
Se utilizó `npm.cmd` porque PowerShell bloquea `npm.ps1`. SWC y el inicio de
PostgreSQL requirieron ejecución fuera del aislamiento de Windows.

## Repetir la prueba

Iniciar primero la instancia local indicada arriba. Estos comandos solo
deben ejecutarse contra esa base de pruebas:

```powershell
cd apps/backend
$env:DATABASE_URL = "postgres://game_test@127.0.0.1:55432/bolillo_game_phase15_test"
$env:NODE_ENV = "development"
npx.cmd --no-install medusa exec ./src/scripts/seed-game-character.ts
npx.cmd --no-install medusa exec ./src/modules/game/scripts/verify-phase15.ts
```

La verificación comprueba el destino configurado y deja registros de prueba
con identificadores distintos en cada ejecución. No borra tablas ni datos.
La instancia se detuvo al terminar; sus archivos se conservaron fuera del
repositorio para permitir inspección posterior.

## Pendientes

La fase 1.5 está verificada en local. Se puede comenzar la fase 2 después de
la revisión del usuario. No se crearon endpoints ni integración de compras.
La migración sigue pendiente de aplicación en producción mediante una
operación posterior autorizada. El personaje inicial definitivo deberá
sustituir al ejemplo antes de usarlo fuera de pruebas.
