# Pruebas Game en Medusa Admin

El laboratorio permite consultar Game y, cuando el servidor autoriza la escritura, conceder una skin o registrar una partida para un cliente de pruebas. Las partidas cuentan en las estadísticas reales de esa cuenta. Utiliza una base aislada y usuarios sintéticos para las verificaciones.

## Iniciar el backend

1. Configura el backend con la base de PostgreSQL aislada del equipo. Revisa que `DATABASE_URL` apunte a ese entorno.
2. Configura las listas de acceso descritas abajo. Desde `apps/backend`, ejecuta `npm.cmd run dev` en PowerShell.
3. Abre [Medusa Admin local](http://localhost:9000/app) e inicia sesión con el usuario administrativo autorizado. Selecciona **Pruebas Game** en el menú lateral. La ruta directa es `/app/game-tests` y también valida el acceso.

## Inicializar el catálogo Game

El seed prepara `example-free-character` como inicial gratuito y `example-test-skin-01` y `example-test-skin-02` como skins de prueba activas. Solo escribe en el catálogo. Las skins de prueba se mantienen bloqueadas hasta que se conceden a un cliente.

Para apuntar a Supabase, abre **Connect** en el proyecto de producción y toma de ahí el identificador del proyecto y el destino de la conexión. El origen de referencia debe ser el proyecto que quieres inicializar. En el entorno donde Medusa ya tenga cargada su conexión autorizada, ejecuta desde `apps/backend`:

```powershell
$env:GAME_SEED_EXPECTED_DB = 'db.REEMPLAZA_CON_PROJECT_REF.supabase.co:5432/postgres'
$env:GAME_SEED_SUPABASE_PROJECT_REF = 'REEMPLAZA_CON_PROJECT_REF'
$env:GAME_SEED_APPLY = 'false'
npm.cmd exec -- medusa exec ./src/scripts/seed-game-character.ts
```

Si Medusa usa el pooler, sustituye el primer valor por el host y puerto exactos del pooler del apartado **Connect**, con el nombre de la base, por ejemplo `HOST.pooler.supabase.com:PUERTO/postgres`. Conserva el identificador del proyecto en la segunda variable. El seed valida también el sufijo del usuario del pooler. La vista previa imprime el destino sin credenciales y los códigos por crear. Para una tabla vacía debe listar los tres códigos.

Solo tras confirmar ese resultado y autorizar la carga, ejecuta una vez en la misma consola:

```powershell
$env:GAME_SEED_APPLY = 'true'
try {
  npm.cmd exec -- medusa exec ./src/scripts/seed-game-character.ts
} finally {
  Remove-Item Env:GAME_SEED_APPLY
}
```

En el editor SQL del mismo proyecto, verifica los códigos y su estado:

```sql
select code, name, is_active, is_default
from public.game_character
where code in ('example-free-character', 'example-test-skin-01', 'example-test-skin-02')
  and deleted_at is null
order by code;
```

Debes obtener tres filas activas y una sola marcada como inicial. Abre **Pruebas Game** en un Admin cuyo backend use esa base, elige un cliente y pulsa **Actualizar resultados**. Las skins de prueba aparecerán como bloqueadas para una cuenta que aún no las tenga. Una nueva ejecución del seed omite los códigos existentes. Si detecta otro personaje inicial, o un estado activo o inicial incompatible en alguno de los tres códigos, se detiene antes de crear filas.

## Acceso y modo de pruebas

Configura estas variables **en el servidor** y reinicia Medusa para aplicar cambios.

El ID administrativo se puede consultar en la respuesta de `GET /admin/users/me` con la sesión de ese administrador. El ID de cliente aparece al seleccionar un resultado del buscador del laboratorio, incluso en modo de solo lectura.

| Variable | Uso |
| --- | --- |
| `GAME_TEST_ADMIN_IDS` | IDs de usuarios administrativos de Medusa separados por comas. La lista vacía deja el laboratorio sin acceso. |
| `GAME_TEST_WRITES_ENABLED` | Debe ser exactamente `true` para habilitar escrituras. Predeterminado, `false`. |
| `GAME_TEST_DEPLOYED_WRITES_ENABLED` | Autorización adicional obligatoria en Railway y cuando `NODE_ENV` no es `development` ni `test`. Predeterminado, `false`. |

En local usa `NODE_ENV=development`, incluye al administrador en la lista y activa `GAME_TEST_WRITES_ENABLED` para ejecutar operaciones. Con las escrituras activadas, un administrador autorizado puede modificar los datos Game de cualquier cliente existente en la base conectada. Esto incluye Supabase si es la base del backend local. En un entorno desplegado, activa también `GAME_TEST_DEPLOYED_WRITES_ENABLED`. Para volver a solo lectura, pon `GAME_TEST_WRITES_ENABLED=false`. Retira los IDs administrativos para cerrar también la consulta.

## Operar el panel

1. **Jugador.** Revisa la tabla de clientes o filtra por nombre o correo. Pulsa **Gestionar** en la fila del cliente para abrir sus controles. El nombre, correo e ID del cliente permanecen visibles.
2. **Desbloqueo de skins.** Selecciona un personaje activo bloqueado y confirma. El código que aparece entre paréntesis es el que usa Game. La concesión se guarda con el origen existente `reward`, sin orden y con una entrada de log que identifica al administrador, cliente y personaje. Un personaje ya concedido mantiene su registro y origen anteriores. Un origen persistente separado, como `admin_test`, requeriría ampliar el enum del modelo con una migración propia.
3. **Registro de partidas.** Selecciona un personaje activo desbloqueado. Ingresa enteros de 0 a 1 000 000 para bajas y de 0 a 86 400 para segundos. Confirma para enviar. El formulario propone 24 bajas y 318 segundos cuando puedes escribir, y permite copiar el UUID generado.
4. **Reenviar misma partida.** Repite el último UUID, personaje, bajas y duración. Un registro nuevo devuelve 201 y un reintento idéntico devuelve 200. Si el UUID ya tiene un cuerpo diferente, devuelve 409. Tras un timeout, actualiza resultados y usa el reenvío para resolver si el servidor recibió la partida.
5. **Consulta de resultados.** El panel se actualiza tras una operación confirmada. Usa **Actualizar resultados** para consultar de nuevo. Un cliente sin partidas muestra ceros. Una cuenta que nunca inicializó Game puede mostrar «Ninguno» como personaje equipado. La lectura administrativa no asigna el personaje inicial ni crea registros.

Para comprobar el storefront, inicia sesión allí con **la misma cuenta de cliente** y abre **Mi cuenta → Resumen**. Compara los totales y el inventario. El primer acceso a Game desde Store puede asignar el personaje inicial según el comportamiento normal del módulo.

## API de administración

| Ruta | Resultado |
| --- | --- |
| `GET /admin/game-tests` | Entorno y estado de escrituras. |
| `GET /admin/game-tests/:customer_id` | Cliente, permiso de escritura, perfil y catálogo con inventario. |
| `POST /admin/game-tests/:customer_id/unlock` | Cuerpo con `character_code`. Devuelve 201 si concede la skin, 200 si ya existía. |
| `POST /admin/game-tests/:customer_id/runs` | Cuerpo con `run_id`, `character_code`, `zombies_killed` y `duration_seconds`. Devuelve 201 al crear, 200 al repetir y 409 si el cuerpo contradice el UUID existente. |

El servidor exige una sesión o credencial Bearer de administrador y comprueba su ID autenticado. Para escribir también verifica el entorno y que el cliente exista. La búsqueda reutiliza `GET /admin/customers?q=...`.

| Error | Cómo interpretarlo |
| --- | --- |
| 400 | Cuerpo inválido, campo fuera de rango, UUID incorrecto o personaje no desbloqueado para la partida. |
| 401 | Sesión administrativa ausente o inválida, incluida una credencial de cliente. |
| 403 | Administrador fuera de la lista o escrituras desactivadas. |
| 404 | Cliente inexistente, personaje inexistente o inactivo. La lógica de registro de Game también requiere un personaje inicial activo configurado. |
| 409 | El UUID pertenece a una partida con datos distintos. |
| 500 | Error interno. Consulta los logs del backend. |
| Red, timeout o respuesta inesperada | Comprueba el servicio y actualiza resultados. Para una partida ya enviada, reintenta con el mismo UUID y los mismos datos. |

## Verificación automatizada

El script HTTP levanta el router real de Medusa, autentica cuentas sintéticas y comprueba permisos, escrituras, inventario, idempotencia y coincidencia con el perfil Store. Solo acepta `NODE_ENV=development` o `test` y la base aislada `bolillo_game_admin_lab` en `127.0.0.1:55482`. Usa un clúster preparado para esta prueba y aplica allí las migraciones existentes.

Desde `apps/backend` configura `DATABASE_URL` para ese clúster y `GAME_TEST_LOCAL_PASSWORD` con una contraseña desechable de al menos 12 caracteres. Esta última variable se usa solo en el script y no forma parte del laboratorio desplegado.

```powershell
npm.cmd exec -- medusa exec ./src/modules/game/scripts/verify-admin-game-tests.ts
```

El script deja las cuentas y registros sintéticos en la base aislada. Al terminar, informa los IDs de los fixtures para usar el mismo entorno en una comprobación visual de Admin.

Para comprobar el catálogo inicializado, usa la base aislada `bolillo_game_seed_lab` en el mismo puerto. Ejecuta primero el seed contra esa base y luego añade el argumento `seeded` al comando de verificación. Este modo comprueba el catálogo inicial, el inventario de una cuenta nueva, la concesión de una skin de prueba, su equipamiento y la idempotencia de las partidas.
