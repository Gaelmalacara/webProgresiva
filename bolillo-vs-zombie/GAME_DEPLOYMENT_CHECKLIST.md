# Checklist de despliegue de Game

Procedimiento para una ventana aprobada de publicación. La fase 4 usa exclusivamente PostgreSQL local. `Migration20261112200320` está registrada en `127.0.0.1:55432/bolillo_game_phase15_test`. En la última revisión autorizada de Supabase, la migración y las cuatro tablas faltaban. Confirma de nuevo el estado durante la ventana de publicación.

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

3. **Revisa todas las migraciones pendientes.** Compara los nombres de la versión exacta de Medusa y de los módulos habilitados del artefacto aprobado con el registro `public.mikro_orm_migrations` si el esquema confirmado es `public`. Revisa también el pre-deploy efectivo del servicio. La comparación anterior, hecha con la configuración de desarrollo, encontró únicamente `Migration20261112200320` pendiente. Si aparecen migraciones inesperadas, tablas parciales o incoherencias en el registro, detén el cambio y revisa el estado.
4. **Aplica la migración de Game tras la autorización.** Ejecuta una sola vez desde `apps/backend`, con el código aprobado y el entorno de producción verificado:

   ```sh
   npm exec -- medusa db:migrate --skip-links --skip-scripts --skip-search
   ```

   El comando aplica las migraciones de esquema pendientes de todos los módulos habilitados. Las opciones omiten sincronización de enlaces, scripts de datos e índices de búsqueda. Si se usa el pre-deploy de Railway para este paso, revisa su comando efectivo y acuerda un único responsable. El comando genérico `npm run migrate --workspace=@dtc/backend` incluye las etapas omitidas arriba. [Pre-deploy de Railway](https://docs.railway.com/deployments/pre-deploy-command)

5. **Verifica las cuatro tablas.** Repite la consulta del paso 2. En el esquema acordado deben aparecer `game_character`, `player_character`, `game_run` y `game_player_profile`. Confirma la fila:

   ```sql
   SELECT name FROM public.mikro_orm_migrations
   WHERE name = 'Migration20261112200320';
   ```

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
8. **Verifica el Event Bus y los subscribers.** En producción, `medusa-config.ts` selecciona `@medusajs/medusa/event-bus-redis` con `REDIS_URL`. El prestart exige esa variable y `NODE_ENV=production`. Confirma acceso al Redis previsto desde Railway y que el proceso que consume eventos use el mismo Redis y el mismo código que el backend. El modo `shared` permite que un único backend atienda HTTP y procese eventos. Si el servicio efectivo es `server` sin consumidor, el subscriber queda sin procesar. La prueba local utilizó el Event Bus en memoria. [Redis Event Module](https://docs.medusajs.com/resources/infrastructure-modules/event/redis) · [Modos de worker de Medusa](https://docs.medusajs.com/learn/production/worker-mode)

## Publicación y comprobaciones

9. **Publica la revisión aprobada en Railway.** Confirma que la rama incluya el subscriber, workflow y migración. El backend del repositorio usa `npm run build --workspace=@dtc/backend` y `npm run start --workspace=@dtc/backend`. Verifica `PORT`, `NODE_ENV=production`, `DATABASE_URL`, `REDIS_URL`, los secretos JWT/cookie y los orígenes HTTPS `STORE_CORS`, `ADMIN_CORS` y `AUTH_CORS` en el entorno efectivo.
10. **Ejecuta las pruebas posteriores.** Comprueba `GET /health`, login y catálogo autenticado. Verifica el personaje inicial, una partida nueva y su repetición. Con una cuenta sandbox, completa el checkout de una variante asociada, confirma la captura, revisa los logs del consumidor de `payment.captured` y `order.placed`, y comprueba el `order_id` del desbloqueo y el catálogo del comprador. Confirma que otra cuenta conserva bloqueado ese personaje. Repite con un producto normal y una orden sin captura completa. Registra evidencias sin credenciales ni datos de clientes.

Si falla la publicación, detén las pruebas de compras y revisa la versión, el destino y los logs. Coordina el retorno a una versión compatible del backend y conserva los datos de Game. El método `down()` de la migración elimina las cuatro tablas y sus datos.

## Límites comprobados en fase 4

- La compra automatizada usó PostgreSQL local y el proveedor interno `pp_system_default`. Quedan por validar el checkout con proveedor externo en sandbox y la entrega de eventos con Redis en el entorno de publicación.
- La idempotencia protege los desbloqueos ante reentregas. La versión instalada de Redis Event Bus usa un intento por defecto salvo opciones de emisión distintas. Si un evento falla, revisa los logs y el procedimiento operativo de recuperación antes de abrir ventas. La aplicación carece de un reconciliador automático de compras perdidas.
- Los reembolsos ya registrados afectan la comprobación del importe antes de conceder propiedad. La revocación automática de personajes concedidos tras un reembolso posterior queda fuera del flujo actual.
