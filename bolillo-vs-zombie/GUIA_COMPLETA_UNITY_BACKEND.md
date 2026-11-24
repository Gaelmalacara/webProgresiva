# Bolillo vs Zombie · Guía completa de integración con Unity

Sigue esta guía desde una escena vacía hasta registrar una partida y mostrar sus estadísticas. Si solo quieres comprobar la conexión, usa [Inicio rápido](UNITY_INICIO_RAPIDO.md). El [contrato HTTP](GAME_API.md) y la [colección Postman](GAME_API.postman_collection.json) acompañan los ejemplos.

## 1. Arquitectura

```text
Unity ── HTTPS y JSON ──► API REST de Medusa en Railway ──► PostgreSQL en Supabase
```

Unity ejecuta movimiento, habilidades, combate, reglas y menús. Envía credenciales al autenticar, un código al equipar y un resumen por partida. Lee el catálogo, el inventario, la selección y las estadísticas. Medusa 2.21.2 comparte las cuentas con la tienda, valida la identidad y la propiedad de personajes, procesa los desbloqueos por compra y deduplica partidas. PostgreSQL conserva los datos entre sesiones. Supabase aloja esa base y Railway expone la API. La conexión HTTPS protege las credenciales durante el transporte. Unity accede a los datos a través de la API para que el servidor pueda aplicar los permisos de cada cliente.

## 2. Preparación y archivos

1. Instala Unity Hub y abre el proyecto del equipo. Usa la versión indicada en `ProjectSettings/ProjectVersion.txt`. Configura Visual Studio, Rider u otro editor C# en **Edit → Preferences → External Tools**.
2. Necesitas conexión a Internet, la URL HTTPS de Railway, la clave publicable del mismo entorno y acceso a una cuenta de cliente de pruebas. Usa un entorno autorizado para pruebas que crean cuentas, partidas o cambios de equipamiento. Postman es opcional.
3. Copia la carpeta [Scripts](docs/unity-examples/Scripts) dentro de `Assets/`. Si tu proyecto ya tiene `Assets/Scripts`, conserva la organización de estas subcarpetas y los nombres de archivo. Abre **Window → General → Console**.

| Archivo bajo `Assets/Scripts/` | Uso |
| --- | --- |
| [API/GameContracts.cs](docs/unity-examples/Scripts/API/GameContracts.cs) | Clases serializables con los campos del contrato. |
| [API/GameApiClient.cs](docs/unity-examples/Scripts/API/GameApiClient.cs) | HTTP, errores, encabezados y JSON. |
| [Auth/GameAuth.cs](docs/unity-examples/Scripts/Auth/GameAuth.cs) | Registro, inicio y cierre de sesión y JWT en memoria. |
| [Game/GameSession.cs](docs/unity-examples/Scripts/Game/GameSession.cs) | Catálogo, equipamiento, perfil, registro y reenvío de partida. |
| [UI/GameDemo.cs](docs/unity-examples/Scripts/UI/GameDemo.cs) | Botones y resultados de una escena de prueba. |

Los cinco scripts se compilaron con Roslyn contra los ensamblados instalados de Unity **6000.6.0f1**. El flujo HTTP se verificó previamente con el backend Medusa compilado y PostgreSQL local de pruebas, incluidos el `201` inicial, el `200` de reenvío y una sola partida persistida. Falta ejecutar la escena en Play Mode, probar el build de destino y confirmar las rutas en el origen público. Los JSON de esta guía reproducen el contrato observado y usan valores de ejemplo.

## 3. URL, encabezados y credenciales

En el Inspector de **Game Api Client**, pon el origen público del backend en **Base Url**. Usa `https://<DOMINIO_HTTPS_DEL_BACKEND_RAILWAY>` como marcador y sustitúyelo completo. La configuración revisada no contiene un origen público verificable. Confirma el dominio asignado al servicio en Railway y abre `GET /health`. Un `200` confirma conectividad. El catálogo autenticado confirma que Game está disponible. Usa el dominio del backend sin `/app`, `/store` ni parámetros. El cliente de ejemplo admite HTTP de loopback solo dentro del editor para pruebas locales.

| Dato | Uso y ubicación |
| --- | --- |
| Clave publicable | Identifica el alcance público de la tienda. Solicita al administrador la clave activa en Medusa Admin, **Settings → Publishable API Keys** o su equivalente traducido, y colócala en **Publishable Key**. Se puede distribuir con el cliente y por sí sola no autentica al jugador. |
| JWT de cliente | Lo devuelve el login en `token`. Guárdalo en memoria y envíalo como Bearer. Trata el JWT como credencial de sesión. |
| `DATABASE_URL`, `JWT_SECRET`, credenciales de Redis y claves administrativas | Van exclusivamente en el servidor. Nunca las incluyas en escenas, scripts, builds o reportes. |

| Petición | `Content-Type: application/json` | `x-publishable-api-key` | `Authorization: Bearer …` |
| --- | --- | --- | --- |
| GET de salud | — | — | — |
| POST de identidad o login | Sí | — | — |
| POST de Customer | Sí | Sí | JWT de registro |
| GET de Game | — | Sí | JWT de cliente |
| POST de Game | Sí | Sí | JWT de cliente |

Consulta la [referencia oficial de clave publicable](https://docs.medusajs.com/api/store/publishable-api-key).

## 4. Cliente HTTP

Copia [GameApiClient.cs](docs/unity-examples/Scripts/API/GameApiClient.cs) completo con [GameContracts.cs](docs/unity-examples/Scripts/API/GameContracts.cs). La corrutina cede el control con `yield return request.SendWebRequest()` y libera los recursos con `using`. Los POST usan JSON en UTF-8. Configura **Timeout Seconds** en 15 para comenzar. La respuesta llega al callback de éxito o error. `GameApiError.Status` guarda el estado HTTP cuando existe y puede ser cero ante configuración incorrecta, desconexión o timeout. El ejemplo evita registrar cuerpos con información privada y no sigue redirecciones.

`JsonUtility` usa clases `[Serializable]` y campos públicos con el nombre exacto del JSON. Usa un objeto envolvente para arrays y evita diccionarios. Campos ausentes pueden quedar como valores predeterminados. El ejemplo verifica campos esenciales como `token`, `characters`, `owned_characters` y el UUID confirmado. Comprueba el JSON crudo en Postman si un campo aparece vacío o en cero inesperadamente. `/health` se comprueba por su estado porque puede devolver texto. No hace falta instalar Newtonsoft.Json.

## 5. Registro y login

### Alta de una cuenta

1. Envía `POST /auth/customer/emailpass/register` con `{"email":"jugador@example.com","password":"<CONTRASEÑA_DE_PRUEBA>"}`. El `200` devuelve `{"token":"<JWT_DE_REGISTRO>"}`.
2. Envía `POST /store/customers` con ese token como Bearer, la clave publicable y `{"email":"jugador@example.com"}`. El `200` devuelve un objeto `customer`. El ejemplo comprueba `customer.id`. Este es el fragmento que consume: `{"customer":{"id":"<ID_CUSTOMER>"}}`.
3. Haz login y comprueba que el catálogo devuelva `200`. Si se creó la identidad pero falló el alta del Customer, revisa la clave y el estado del registro. La documentación oficial contempla autenticar una identidad existente y completar con su token el alta que falta. Coordina ese caso con el encargado del backend si la cuenta permanece incompleta.

Consulta el [flujo oficial de registro de cliente](https://docs.medusajs.com/resources/storefront-development/customers/register).

### Cuenta existente

Envía `POST /auth/customer/emailpass` con `email` y `password` en JSON. El `200` devuelve `{"token":"<JWT_DE_CLIENTE>"}`. El componente [GameAuth.cs](docs/unity-examples/Scripts/Auth/GameAuth.cs) comprueba además el catálogo con ese token antes de activar la sesión. Si llamas a login desde tu propio `MonoBehaviour`, usa `StartCoroutine(auth.Login(correo, contraseña, AlEntrar, MostrarError));`. [GameDemo.cs](docs/unity-examples/Scripts/UI/GameDemo.cs) implementa los callbacks y las referencias.

Tras un rechazo de credenciales en login, muestra «Revisa el correo y la contraseña». Si el JWT llegó pero falló el catálogo, diagnostica el estado de esa petición. Un `401` en rutas Game limpia la sesión y requiere un nuevo login. Vuelve a usar la misma cuenta y el mismo entorno antes de reenviar una partida pendiente. Cerrar sesión borra el JWT en memoria y limpia el menú. Usa un campo enmascarado y borra la contraseña del formulario al enviarla. Excluye credenciales y JWT de logs y `PlayerPrefs`. Para persistencia de sesión, usa un almacén seguro adecuado para la plataforma.

Consulta la [autenticación oficial con JWT](https://docs.medusajs.com/resources/storefront-development/customers/login).

## 6. Catálogo y equipamiento

`GET /store/game/characters` usa Bearer y clave publicable. Devuelve `200` con los personajes activos y, si hace falta, inicializa la asignación del personaje gratuito.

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

Vincula cada `code` a su prefab o componente. Muestra `name`, `description` si existe y los dos campos de habilidad. `unlocked` indica propiedad, así que deshabilita Equipar si es falso. `equipped` marca la selección. Si aparece un código sin prefab asociado, coordina el mapeo antes de habilitarlo en una partida. Al abrir el menú llama a `game.Characters(...)`, como en `LoadCatalog()`.

`POST /store/game/characters/equip` acepta solo `{"character_code":"example-free-character"}`. El código admite de 1 a 100 caracteres tras recortar espacios. El `200` devuelve `{"equipped_character":"example-free-character"}`. El servidor verifica que el personaje esté activo y sea del cliente. Un personaje activo ajeno devuelve `400`; un código inexistente o inactivo devuelve `404`. Actualiza tu selección tras el éxito de `game.Equip(...)` y recarga el catálogo, como hace `EquipAndRefresh()`. Al reabrir el videojuego, recupera la selección del catálogo o del perfil. El cliente no concede personajes.

## 7. Partidas y reintentos

`POST /store/game/runs` acepta exactamente estos campos.

```json
{
  "run_id": "b65b268f-8542-44a2-a5f4-a1b965ddcf20",
  "character_code": "example-free-character",
  "zombies_killed": 24,
  "duration_seconds": 318
}
```

`run_id` es un UUID normalizado a minúsculas y deduplicado por cliente. Las eliminaciones admiten enteros de 0 a 1 000 000. La duración admite enteros de 0 a 86 400 segundos. El código debe corresponder a un personaje activo del inventario y admite de 1 a 100 caracteres tras recortar espacios. El servidor toma el cliente del JWT y los campos extra se rechazan.

```json
{
  "created": true,
  "run": {
    "run_id": "b65b268f-8542-44a2-a5f4-a1b965ddcf20",
    "character_code": "example-free-character",
    "zombies_killed": 24,
    "duration_seconds": 318
  }
}
```

1. Conecta el evento de inicio a `game.BeginRun(codigoEquipado)`. Comprueba el valor devuelto. El script fija el personaje, inicia el reloj y genera `Guid.NewGuid().ToString("D")`.
2. Conecta cada muerte confirmada a `game.CountZombie()`. Llama una vez por zombi desde el evento, fuera de `Update()`.
3. En victoria o derrota, llama a `game.FinishRun()`. Calcula segundos enteros de reloj real e incluye pausas. Si el diseño excluye pausas, adapta la fuente de tiempo. El método guarda el JSON para el envío.
4. Ejecuta `StartCoroutine(game.SendPending(AlConfirmar, MostrarError));`. El primero devuelve `201` y `created: true`. Un reenvío válido devuelve `200`, `created: false` y el objeto `run` original. Tras confirmar el UUID y estado, borra el pendiente y consulta el perfil. La demo lo hace en `SendAndRefresh()`.
5. Si se corta la red, el servidor pudo guardar la partida antes de la desconexión. Pulsa **Reenviar la misma partida**. Conserva **exactamente el mismo JSON y UUID**. Si ya se guardó, llegará `200` sin sumar de nuevo. Si no se guardó, el primer éxito será `201`. Genera UUID nuevo solo para otra partida.

El ejemplo conserva un pendiente en memoria y evita iniciar otra partida hasta resolverlo. Mantén activo el objeto durante el envío. Si cambias de escena, gestiona estos componentes desde el objeto de sesión del juego. Al cerrar la aplicación se pierde el pendiente. Para recuperarlo tras reiniciar, escribe el JSON exacto en un archivo local de forma atómica, ligado al entorno y a un identificador estable de Customer verificado por el servidor. Recupéralo tras autenticar a ese mismo cliente y elimínalo al recibir confirmación. Guarda únicamente el resumen de la partida y los identificadores necesarios, sin JWT ni contraseñas.

## 8. Perfil y estadísticas

`GET /store/game/profile` usa Bearer y clave publicable. Devuelve `200`.

```json
{
  "total_runs": 1,
  "total_zombies_killed": 24,
  "best_run": 24,
  "total_playtime_seconds": 318,
  "equipped_character": "example-free-character",
  "owned_characters": ["example-free-character"]
}
```

Las cifras empiezan en cero. `best_run` es el máximo de eliminaciones en una partida. El tiempo se acumula en segundos. `owned_characters` contiene códigos y `equipped_character` admite `null`. En `GameDemo.LoadProfile()`, `game.Profile(...)` actualiza el objeto que muestran los controles de texto. En un menú real, asigna los mismos campos a los textos del HUD en el callback de éxito. Si el POST ya se confirmó y el GET falla, reintenta solo el perfil. Muestra «Partida guardada. Estadísticas pendientes de actualizar».

## 9. Compras y actualización del catálogo

1. El jugador usa la misma cuenta de cliente en la tienda y compra la variante vinculada al personaje.
2. Medusa procesa la orden. El workflow verifica el cliente, la validez de la orden, una captura neta positiva suficiente en la misma moneda y la relación con un personaje activo.
3. El backend registra la propiedad. Al abrir el menú de nuevo, llama a `RefreshCatalog()` en la demo o a `game.Characters(...)` en el menú real.
4. Cuando la API devuelva `unlocked: true`, habilita Equipar. Si el evento sigue procesándose, ofrece una actualización manual o un número acotado de GET con espera.

Unity no dispone de una operación pública de desbloqueo manual. El workflow y el subscriber están implementados. La validación de extremo a extremo con un proveedor externo en sandbox o producción requiere evidencia separada.

## 10. Escena mínima en Unity

1. Crea una escena vacía con **File → New Scene** y guarda `Assets/Scenes/PruebaGameApi.unity`.
2. En **Hierarchy → Create Empty**, crea **BackendDemo**. En **Add Component** agrega `GameApiClient`, `GameAuth`, `GameSession` y `GameDemo`. `GameContracts` contiene clases de datos.
3. En **Game Api Client** completa **Base Url**, **Publishable Key** y deja **Timeout Seconds** en 15. Arrastra **BackendDemo** al campo **Api** de **Game Auth**. En **Game Session** asígnalo a **Api** y **Auth**. En **Game Demo** asígnalo a **Api**, **Auth** y **Game**. También puedes arrastrar directamente el encabezado del componente compatible.
4. Abre **Game** y **Console**, pulsa **Play** y usa los controles IMGUI que aparecen en Game. La escena no necesita Canvas, EventSystem ni TextMeshPro. Si el menú falta, comprueba que **BackendDemo** y **GameDemo** estén activos y corrige los errores rojos de Console.
5. Pulsa **Comprobar /health**. Tras `200`, inicia sesión con la cuenta de pruebas. Usa **Registrar cuenta nueva** únicamente para un alta autorizada.
6. Pulsa **Consultar personajes**, identifica el personaje equipado y pulsa **Equipar** en un personaje propio. Puedes confirmar la petición incluso si el único personaje ya estaba equipado.
7. Pulsa **Consultar estadísticas** para fijar la línea base. Pulsa **Simular partida**. La demo registra tres eliminaciones y la duración puede ser cero. Verifica que aparece la confirmación en Game y Console y que los totales suben una vez. Para un timeout usa **Reenviar la misma partida**. Comprueba la deduplicación de forma determinista en Postman.
8. Cierra sesión, vuelve a entrar y confirma persistencia. Conecta después los eventos reales de inicio, muerte y final del juego. Prueba Play Mode y el build de destino, especialmente WebGL.


## 11. Diagnóstico y soluciones

Prueba primero `/health` con la misma URL. Luego reproduce la petición con Postman, usando la misma clave y una cuenta de pruebas. Si Postman funciona y Unity falla, revisa el Inspector, los encabezados, el JSON y la consola de la plataforma. Si ambos fallan, compara el origen y el SHA desplegado y entrega evidencia al encargado.

### Errores HTTP

| Síntoma | Cómo identificarlo y resolverlo | Mensaje para el jugador y responsable |
| --- | --- | --- |
| **400** en Game | Comprueba la clave. Si un GET válido funciona, revisa el cuerpo POST. Envía JSON UTF-8, campos exactos, enteros válidos y un personaje activo propio. Al equipar o usar un personaje activo ajeno, el backend responde `400`. | «Revisa los datos o elige un personaje disponible». Unity corrige su payload o UI. Backend verifica clave e inventario si son incoherentes. |
| **401** en Game | Comprueba el encabezado `Bearer` con espacio, token de cliente y entorno. Borra el JWT y autentica de nuevo. Si el login da token pero Game sigue fallando, comprueba el alta del Customer. | «Vuelve a iniciar sesión». Unity renueva la sesión. Backend verifica la asociación a Customer si se reproduce con una cuenta conocida. |
| **401** al hacer login | Verifica el entorno y que el correo y contraseña de prueba sean válidos. Compara con Postman y evita reintentos en bucle. | «Revisa el correo y la contraseña». El jugador corrige datos. Backend revisa si una cuenta conocida falla en ambas herramientas. |
| **403** | Denegación general. Game reporta el bloqueo de personaje con `400`. Revisa si interviene un proxy, la URL o una regla de acceso. | «El servicio rechazó el acceso». Unity coteja la configuración. Backend revisa el acceso si persiste. |
| **404** | Si funciona salud, verifica método, ruta y SHA. Si el mensaje dice que falta exactamente un personaje inicial activo, revisa el seed. Si el código es inexistente o inactivo, recarga el catálogo. | «Personaje no disponible» o «El catálogo aún no está disponible». Unity corrige rutas o códigos. Backend atiende seed y despliegue. |
| **409** | Game responde `200` a un reenvío válido, con `created: false`. Ante un `409`, anota la ruta y el mensaje sanitizado. Para un alta, revisa si ya existe la identidad antes de volver a crearla. Para una partida, conserva el UUID. | «La operación necesita revisión». Unity confirma qué acción se envió. Backend investiga un `409` inesperado en Game. |
| **422** | Game usa `400` para validación. Si observas `422`, revisa la ruta y la respuesta en Postman para saber qué servicio la emitió. | «Hay datos que requieren corrección». Unity corrige el JSON si difiere del contrato. Backend investiga si reproduce con una solicitud válida. |
| **429** | Posible límite de infraestructura. No hay una cuota Game confirmada. Si llega `Retry-After`, respétalo. Reduce clics y consultas repetidas. | «Demasiados intentos. Espera un momento». Unity limita frecuencia. Backend revisa el límite si afecta tráfico normal. |
| **500** | Reproduce una vez con una carga de pruebas conocida y apunta la hora. Si ocurrió tras enviar una partida, conserva el cuerpo. | «El servidor tuvo un error». Backend revisa logs y base de datos. Unity ofrece reenvío acotado si el problema parece temporal. |
| **502 / 503** | Comprueba salud desde otro cliente. Consulta si el servidor está arrancando o si Railway reporta indisponibilidad. | «Servicio temporalmente no disponible». Unity espera y conserva el pendiente. Backend revisa despliegue o disponibilidad. |

### Red, formato y estado del jugador

| Síntoma | Cómo identificarlo y resolverlo | Mensaje para el jugador y responsable |
| --- | --- | --- |
| Unity sin Internet | Estado de red sin HTTP y otras páginas no responden. Restablece la conexión y vuelve a probar salud. | «Comprueba tu conexión». Verifica la red del dispositivo. |
| Railway no responde | Salud falla desde dos clientes conectados. Comprueba el dominio y consulta el estado del servicio. | «El servidor no está disponible». Informa a backend con la hora y el resultado. |
| URL incorrecta | Aparece DNS, redirección, HTML o error de configuración. Pon en **Base Url** el origen del backend, sin rutas. | «No se pudo conectar al servidor configurado». Corrige el Inspector. |
| Certificado HTTPS | Falla antes de recibir HTTP. Abre el origen en navegador, verifica reloj, dominio y certificado. Mantén activa la validación TLS. | «No se pudo establecer una conexión segura». Corrige reloj u origen. Backend revisa el certificado si también falla en el navegador. |
| Timeout | El cliente dejó de esperar. Para una partida puede existir escritura aunque falte la confirmación. Reconecta y reenvía el cuerpo y UUID originales. | «No recibimos confirmación. Puedes reintentar». Unity conserva el pendiente. Comparte tiempos con backend si persiste. |
| Respuesta vacía o HTML | Salud admite texto. Un `2xx` vacío o HTML en Game indica un formato inesperado. Inspecciona estado y tipo de contenido, y revisa el origen o proxy. | «El servidor respondió en un formato inesperado». Unity corrige el origen o escala con estado y tipo de contenido. Conserva el pendiente hasta un acuse válido. |
| JSON inválido o valores predeterminados | Coteja los DTO con el cuerpo en Postman. Usa campos públicos con nombres exactos, enteros donde corresponda y el objeto exterior de la respuesta. | «No se pudieron leer los datos». Unity corrige el DTO si la API cumple. Backend investiga una ruptura del contrato. |
| API Key incorrecta | GET de Game da `400` con JWT válido. Comprueba el encabezado y reemplaza la clave por una activa del mismo entorno. | «La configuración de acceso necesita revisión». Unity ajusta el Inspector. El administrador confirma la clave. |
| JWT de otro entorno | Aparece `401` después de cambiar la URL. Borra sesión y entra de nuevo en el destino usando su clave. | «Vuelve a iniciar sesión en este entorno». Unity evita reutilizar sesiones entre entornos. |
| Identidad sin Customer | Se recibe token de registro pero Game devuelve `401`. Completa `POST /store/customers`, comprueba `customer.id` y obtén JWT de login. | «Completa el alta de tu cuenta». Unity corrige el flujo. Backend atiende casos parciales. |
| CORS en Unity WebGL | Postman o editor funcionan. En DevTools → Network revisa `OPTIONS`, el origen exacto del build y si la respuesta permite métodos y encabezados. Usa un servidor HTTPS para el build y evita `file://`. | «El navegador bloqueó la conexión». Unity confirma el origen donde sirve el juego. Backend revisa `STORE_CORS` y `AUTH_CORS`, incluida la autorización de `Authorization`, `Content-Type` y `x-publishable-api-key`. |
| Perfil no actualizado | Tras confirmar el POST, llama a perfil con el mismo cliente. Compara con la línea base. Si falla el GET, vuelve a consultar únicamente el perfil. | «Partida guardada. Estadísticas pendientes de actualizar». Unity corrige el orden de llamadas. Backend revisa discrepancias persistentes. |
| Duplicado de partida | Compara UUID, cliente y cuerpo en ambos envíos. Se espera `201` y luego `200`. Si aumentó dos veces, comprueba si se generaron dos UUID. | «Tu partida ya estaba guardada». Unity conserva UUID y bloquea clics rápidos. Backend investiga si el UUID y el cliente eran iguales. |
| Personaje bloqueado | Observa `unlocked: false` o el error de propiedad `400`. Recarga el catálogo y desactiva Equipar. | «Este personaje todavía está bloqueado». Unity corrige la UI. Backend verifica inventario si debería estar adquirido. |
| Compra confirmada sin desbloqueo | Confirma misma cuenta y entorno, captura y asociación entre variante y personaje. Refresca un par de veces con espera. | «Estamos actualizando tu inventario». Backend revisa el evento y la propiedad si persiste. Comparte una referencia de orden autorizada por canal privado. |

### Cuándo reintentar

- Para GET, permite hasta dos reintentos ante fallos temporales, por ejemplo tras uno y tres segundos. Respeta `Retry-After`. Las lecturas de Game pueden inicializar perfil y personaje gratuito, y se pueden repetir.
- Para partidas, reutiliza el mismo JSON y UUID con la misma cuenta. El ejemplo usa un botón manual y carece de reintentos infinitos. Una respuesta ilegible no confirma el envío.
- Para equipar, consulta primero el catálogo tras un fallo ambiguo. Repite el mismo código solo si sigue siendo la selección deseada. Evita cambios simultáneos.
- Ante errores de validación, identidad, permisos o recursos, corrige primero la causa. Evita reintentar automáticamente registro o creación de Customer tras un timeout. Comprueba qué etapa se completó.

### Evidencia para el encargado del backend

Envía método, ruta, estado HTTP o de red, mensaje sanitizado, fecha y hora con zona, entorno, build, pasos de reproducción y `run_id` cuando corresponda. Indica si falla también en Postman y si la plataforma es editor o WebGL. Excluye JWT, contraseñas, cadenas de conexión y datos personales innecesarios. Revisa encabezados y payload antes de compartir capturas.

## 12. Pruebas con Postman

1. Abre **Import → Files** e importa [GAME_API.postman_collection.json](GAME_API.postman_collection.json). Crea y selecciona un entorno local de pruebas.
2. Define `base_url`, `publishable_key`, `customer_email` y `customer_password`. Guarda datos de cuenta solo en valores locales privados. Deja vacíos `registration_token`, `customer_token` y `run_id`. Elige `character_code` del catálogo real. El valor de ejemplo puede diferir.
3. Para una cuenta existente ejecuta **3. Iniciar sesión**. Para un alta autorizada empieza en 1, luego crea el Customer y haz login. La colección guarda los tokens en variables del entorno.
4. Consulta perfil y catálogo. Apunta la línea base. Prueba Equipar con un código propio, espera `200` y confirma el indicador al consultar de nuevo.
5. Con `run_id` vacío, ejecuta el paso **6**. Espera `201`, `created: true` y el UUID generado. Ejecuta el paso **7** conservando `run_id` y `character_code`. Espera `200`, `created: false` y el mismo objeto `run`. Vacía el UUID solo para iniciar una partida nueva.
6. Consulta el perfil. El ejemplo envía 24 zombis y 318 segundos. Los totales deben aumentar una sola vez en 1, 24 y 318. `best_run` será el máximo del valor anterior y 24.
7. Prueba un GET sin JWT (`401`), un GET sin clave con JWT válido (`400`), un POST con UUID inválido (`400`) y equipar un código inexistente (`404`). Si existe un personaje activo bloqueado, intenta equiparlo (`400`) y confirma que el inventario sigue igual. Si modificas encabezados o JSON para provocar errores, usa una copia local de la solicitud.
8. Limpia tokens y credenciales del entorno privado al terminar. No exportes un entorno con datos de la cuenta ni uses compras reales para probar.

## 13. Seguridad básica

Cualquier persona que tenga el build puede inspeccionar el cliente. `DATABASE_URL`, `JWT_SECRET` y las credenciales de Redis quedan en el servidor. El backend identifica al jugador desde el JWT y valida la propiedad. El UUID evita repeticiones de una misma partida. Las eliminaciones y el tiempo los informa Unity, por lo que esas cifras no constituyen evidencia independiente del juego ni un control antitrampas. Usa HTTPS en producción.

## 14. Checklist de entrega

Anota fecha, entorno, versión de Unity, plataforma, versión de la app y evidencia sanitizada.

- [ ] La URL HTTPS devuelve `200` en salud.
- [ ] El login devuelve JWT y el alta de prueba devuelve un Customer.
- [ ] JWT y clave del mismo entorno permiten consultar el catálogo.
- [ ] Se muestran códigos, habilidades, propiedad y selección.
- [ ] Se equipa un personaje propio y se recupera la selección al reabrir.
- [ ] Equipar un personaje activo bloqueado devuelve `400` y conserva el inventario.
- [ ] La primera partida devuelve `201` y actualiza todas las estadísticas.
- [ ] El mismo cuerpo y `run_id` devuelven `200` y no vuelven a sumar.
- [ ] Un timeout permite reenviar el mismo UUID. Un `401` requiere reautenticación de la misma cuenta.
- [ ] Unity sigue respondiendo durante la red y muestra mensajes de sesión, validación y conectividad.
- [ ] Pasan las pruebas en Play Mode y en el build de destino. En WebGL, el origen final pasa CORS.
- [ ] El equipo recibió URL HTTPS, clave publicable y acceso a cuenta de pruebas por separado.
