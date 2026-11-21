# Checklist de despliegue de Game

Procedimiento para una ventana aprobada de publicación. `Migration20261112200320` está registrada en `127.0.0.1:55432/bolillo_game_phase15_test`. En la auditoría de solo lectura del 18 de noviembre de 2026, faltaban la migración y las cuatro tablas en la conexión Supabase configurada. Confirma de nuevo el estado y el destino efectivo durante la ventana de publicación.

## Validación de la revisión candidata

- `demo/develop` en `684250e` contiene Game y diverge de `demo/main` en `098e1bb`. Si Railway sigue `demo/main`, integra Game en esa rama conservando la corrección de arranque de `V2.0`. Verifica el repositorio, la rama y el SHA desplegado en el apartado **Source** del servicio. [Ramas de despliegue en Railway](https://docs.railway.com/deployments/github-autodeploys)
- **Bloqueo de arranque en `684250e`.** El build incluye Game, pero `npm run start --workspace=@dtc/backend` falló con `ENOENT`. El script inicia Medusa desde `apps/backend/.medusa/server`, y la ruta del icono en el archivo de configuración compilado apunta a `.medusa/storefront/src/app/icon.png`. Conserva la resolución del recurso que usa la rama desplegable y valida `GET /health` con el artefacto final antes de ejecutar migraciones.
- Usa `/bolillo-vs-zombie` como raíz de trabajo para que npm encuentre el lockfile y los workspaces. `apps/backend/railway.json` declara build y start, y el pre-deploy efectivo debe comprobarse en el servicio. Si este servicio depende de `railway.json`, verifica los comandos efectivos antes del retiro de Config as Code anunciado para el 1 de diciembre de 2026. [Monorepos en Railway](https://docs.railway.com/deployments/monorepo) · [Config as Code en Railway](https://docs.railway.com/config-as-code)

## Antes de publicar

1. **Respalda Supabase.** Identifica el proyecto correcto, confirma un punto de restauración reciente y registra la hora y el responsable. Si el plan no ofrece el respaldo necesario, prepara un respaldo lógico en almacenamiento protegido y verifica que se pueda restaurar en una base aislada. [Respaldos de Supabase](https://supabase.com/docs/guides/platform/backups)
2. **Confirma el destino.** Comprueba que la `DATABASE_URL` efectiva en el contexto de publicación corresponda al proyecto Supabase aprobado. Contrasta el identificador del proyecto, el host, el puerto, la base y el esquema, sin imprimir la URL completa. Comprueba que Medusa resuelve el esquema esperado en la conexión. Por ejemplo, una sesión de solo lectura puede ejecutar:

   ```sql
   BEGIN READ ONLY;
   SELECT current_database(), current_schema(), current_setting('search_path');
   SELECT table_schema, table_name
   FROM information_schema.tables
   WHERE table_name IN (
     'mikro_orm_migrations', 'game_character', 'player_character',
     'game_run', 'game_player_profile'
   )
   ORDER BY table_schema, table_name;
   COMMIT;
   ```

3. **Revisa todas las migraciones pendientes.** Compara los nombres de Medusa y los módulos habilitados en el artefacto aprobado con `public.mikro_orm_migrations` si el esquema confirmado es `public`. En la auditoría, las dos migraciones de Analytics y las del motor de workflows Redis de Medusa 2.21.2 estaban registradas. La comparación con el registro local y los módulos de producción del repositorio identificó solo `Migration20261112200320` pendiente. Si aparecen migraciones inesperadas, tablas parciales o incoherencias en el registro, detén el cambio.
4. **Aplica ambas migraciones de Game tras la autorización.** El plan para una base sin Game incluye `Migration20261112200320` y, a continuación, `Migration20261119000000`. Esta última habilita RLS sin políticas públicas ni `FORCE ROW LEVEL SECURITY` y revoca los permisos de tabla de `PUBLIC`, `anon`, `authenticated` y `service_role` sobre las cuatro tablas. El propietario conserva acceso y los privilegios por defecto de `public` se mantienen. Confirma que Medusa utiliza el rol propietario o un rol con los permisos de tabla necesarios y capacidad de pasar RLS. Desde la raíz del workspace, con ambas migraciones en el artefacto aprobado y el entorno confirmado, usa este comando como pre-deploy o desde el contexto de despliegue aprobado:

   ```sh
   npm run migrate --workspace=@dtc/backend -- --skip-links --skip-scripts --skip-search
   ```

   Medusa 2.21.2 ejecuta las migraciones pendientes del mismo módulo Game en una transacción de MikroORM. Mantén ambas en la misma ejecución para que PostgreSQL publique las tablas con la protección aplicada. Si falla la protección, la transacción del módulo se revierte. El comando procesa también otros módulos habilitados si tienen migraciones pendientes. Las opciones omiten enlaces, scripts de datos e índices de búsqueda. Evita el flag Medusa `--all-or-nothing`, que intenta ejecutar migraciones `down()` de otros módulos ante fallos. El `up()` inicial intenta retirar seis restricciones únicas antiguas solo en las tablas Game. Si las cuatro faltan, esas operaciones se omiten. [Pre-deploy de Railway](https://docs.railway.com/deployments/pre-deploy-command)

5. **Verifica las cuatro tablas.** Repite la consulta del paso 2. En el esquema acordado deben aparecer `game_character`, `player_character`, `game_run` y `game_player_profile`. Confirma la fila:

   ```sql
   SELECT name FROM public.mikro_orm_migrations
   WHERE name IN ('Migration20261112200320', 'Migration20261119000000');
   ```

   Confirma RLS habilitado en las cuatro tablas y ausencia de permisos efectivos de lectura o escritura, incluso a nivel de columna, para los tres roles de la Data API. En Supabase, revisa **Integrations → Data API** para confirmar si está habilitada y cuáles son los esquemas expuestos. Si está habilitada, verifica el rechazo con credenciales apropiadas en un entorno controlado. La prueba PostgreSQL local no valida el gateway de producción. [Seguridad de la Data API](https://supabase.com/docs/guides/api/securing-your-api)

6. **Inicializa el personaje gratuito si falta.** Comprueba que haya exactamente un personaje activo, predeterminado y sin variante. Si no hay predeterminado y el equipo aprueba el personaje de ejemplo, ejecuta desde `apps/backend` el seed dedicado y vuelve a consultar. Si ya existe un predeterminado inactivo o un código de ejemplo con datos distintos, revisa esos registros antes de continuar. El seed omite un código de ejemplo existente y se detiene si encuentra otro personaje predeterminado.

   ```sh
   npm exec -- medusa exec ./src/scripts/seed-game-character.ts
   ```

   ```sql
   SELECT code, is_active, is_default, product_variant_id
   FROM public.game_character
   WHERE is_default AND deleted_at IS NULL;
   ```

7. **Configura variantes comprables.** Usa el módulo Game desde una operación interna aprobada para guardar el ID de la variante en `product_variant_id`. Confirma que la variante existe en Medusa, tiene precio en la moneda de prueba y se vende en el canal y región correctos. Usa una variante distinta por personaje y activa los personajes destinados a la venta. Configura la clave publicable del canal y emplea un proveedor sandbox para la prueba de checkout.
8. **Verifica el Event Bus y los subscribers.** En producción, `medusa-config.ts` registra Event Bus, motor de workflows, caché y locking con el mismo `REDIS_URL`. Confirma conectividad al Redis existente. Medusa 2.21.2 usa `shared` por defecto cuando `MEDUSA_WORKER_MODE` está ausente. Con `MEDUSA_WORKER_MODE=shared`, el mismo backend atiende HTTP y consume eventos. Si el modo efectivo es `server` y falta un consumidor, el subscriber queda sin procesar. La prueba local utilizó el Event Bus en memoria. [Redis Event Module](https://docs.medusajs.com/resources/infrastructure-modules/event/redis) · [Modos de worker de Medusa](https://docs.medusajs.com/learn/production/worker-mode)

## Publicación y comprobaciones

9. **Publica la revisión aprobada en Railway.** Confirma que la rama incluya el subscriber, workflow y migración. El backend del repositorio usa `npm run build --workspace=@dtc/backend` y `npm run start --workspace=@dtc/backend`. Verifica `PORT`, `NODE_ENV=production`, `DATABASE_URL`, `REDIS_URL`, los secretos JWT/cookie y los orígenes HTTPS `STORE_CORS`, `ADMIN_CORS` y `AUTH_CORS` en el entorno efectivo.
10. **Ejecuta las pruebas posteriores.** Comprueba `GET /health`, el catálogo de la tienda y la lectura de Analytics. Verifica el login, el catálogo Game autenticado, el personaje inicial, una partida nueva y su repetición. Con una cuenta sandbox, completa el checkout de una variante asociada, confirma la captura, revisa los logs del consumidor de `payment.captured` y `order.placed`, y comprueba el `order_id` del desbloqueo y el catálogo del comprador. Confirma que otra cuenta conserva bloqueado ese personaje. Repite con un producto normal y una orden sin captura completa. Registra evidencias sin credenciales ni datos de clientes.

Si falla la publicación, detén las pruebas de compras y revisa la versión, el destino y los logs. Coordina el retorno a una versión compatible del backend y conserva los datos de Game. El método `down()` de la migración elimina las cuatro tablas y sus datos.

## Límites comprobados en fase 4

- La compra automatizada usó PostgreSQL local y el proveedor interno `pp_system_default`. Quedan por validar el checkout con proveedor externo en sandbox y la entrega de eventos con Redis en el entorno de publicación.
- La idempotencia protege los desbloqueos ante reentregas. La versión instalada de Redis Event Bus usa un intento por defecto salvo opciones de emisión distintas. Si un evento falla, revisa los logs y el procedimiento operativo de recuperación antes de abrir ventas. La aplicación carece de un reconciliador automático de compras perdidas.
- Los reembolsos ya registrados afectan la comprobación del importe antes de conceder propiedad. La revocación automática de personajes concedidos tras un reembolso posterior queda fuera del flujo actual.
