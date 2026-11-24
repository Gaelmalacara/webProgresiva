# Bolillo vs Zombie · Integración Android con Kotlin

Esta guía conecta una aplicación nativa de ejemplo con la API que comparte las cuentas de la tienda. Empieza por [Android · Inicio rápido](ANDROID_INICIO_RAPIDO.md) si solo quieres comprobar la conexión. El [contrato Game](GAME_API.md) y la [colección Postman](GAME_API.postman_collection.json) sirven para reproducir peticiones sin Android.

```text
App Android ── HTTPS y JSON ──► Medusa 2.21.2 en Railway ──► PostgreSQL en Supabase
```

La app administra la interfaz, la sesión local y el resumen de la partida. Medusa autentica al Customer, verifica que el personaje pertenezca a su inventario, conserva estadísticas y procesa los desbloqueos de la tienda. PostgreSQL guarda la información entre sesiones. Los ejemplos corresponden a un proyecto Android nuevo. El repositorio revisado carece de un proyecto Gradle Android que sirva como referencia.

## 1. Crear el proyecto y configurar el SDK

1. Instala Android Studio. Desde **New Project → Phone and Tablet**, selecciona **Empty Views Activity**. La plantilla debe generar una Activity basada en Views y AppCompat. **Empty Activity** suele generar Compose, que esta muestra no necesita. Llámalo **Bolillo Vs Zombie Android** y usa el paquete `com.example.bolillovszombie`. Selecciona Kotlin y Kotlin DSL si el asistente ofrece esas opciones.
2. Elige **API 23 o superior** como mínimo de partida para la demo. El dispositivo debe tener una API igual o superior al `minSdk` que quede en el módulo. En **Tools → SDK Manager**, instala la plataforma que pide el `compileSdk` generado, SDK Platform-Tools y Android Emulator si vas a usar un dispositivo virtual. Conserva las versiones de `compileSdk`, `targetSdk`, Gradle, AGP y Kotlin de la plantilla. Si Gradle pide un SDK más alto para una dependencia, revisa el mensaje exacto y actualiza la combinación de SDK y AGP según la herramienta.
3. En **Settings → Build, Execution, Deployment → Build Tools → Gradle**, usa el JDK recomendado por Android Studio para el AGP generado. Sincroniza el proyecto con **Sync Project with Gradle Files**. Para comprobar que el entorno funciona, ejecuta primero la plantilla vacía.
4. En `app/src/main/AndroidManifest.xml`, añade el permiso como hijo directo de `<manifest>`, antes de `<application>`. Conserva la Activity lanzadora y el tema de la plantilla. `INTERNET` se concede al instalar y no se pide con un diálogo en tiempo de ejecución.

   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   ```

5. Copia los cuatro archivos de [docs/android-examples](docs/android-examples) a `app/src/main/java/com/example/bolillovszombie/`. Reemplaza el `MainActivity.kt` generado. Si elegiste otro paquete, adapta las declaraciones `package`, los imports propios y la referencia a la Activity en el manifiesto. Deja que el tema AppCompat de la plantilla cargue la Activity; las vistas de la demo se construyen en Kotlin.

Referencias oficiales de [creación de proyectos](https://developer.android.com/studio/projects/create-project), [permisos para red](https://developer.android.com/codelabs/basic-android-kotlin-compose-getting-data-internet) y [ejecución de la app](https://developer.android.com/studio/run).

### Dependencias

Mantén AppCompat de la plantilla. Para las corrutinas ligadas a la Activity, agrega al bloque `dependencies` de **app/build.gradle.kts** el artefacto Lifecycle. Si el proyecto ya gestiona una versión compatible en el catálogo o declara el artefacto, reutiliza esa versión. Esta es una coordenada publicada que puede usarse como punto de partida en una plantilla compatible.

```kotlin
dependencies {
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
}
```

Mantén `google()` y `mavenCentral()` en la configuración de repositorios generada. Si el catálogo usa, por ejemplo, un alias Lifecycle explícito, usa ese alias en lugar de declarar el mismo artefacto dos veces. En la configuración de referencia, las dependencias de Lifecycle proporcionan las corrutinas usadas por `lifecycleScope`. El transporte `HttpURLConnection` y `org.json` vienen con Android. Esta muestra usa Views y evita añadir Retrofit, OkHttp, Gson o Compose. [Lifecycle 2.8.7](https://developer.android.com/jetpack/androidx/releases/lifecycle#2.8.7) · [Uso de Lifecycle KTX](https://developer.android.com/kotlin/ktx#lifecycle).

### Archivos del ejemplo

```text
app/src/main/java/com/example/bolillovszombie/
├── ApiConfig.kt
├── MainActivity.kt
├── api/GameApi.kt
└── model/GameModels.kt
```

| Archivo completo | Responsabilidad |
| --- | --- |
| [ApiConfig.kt](docs/android-examples/ApiConfig.kt) | Origen HTTPS y clave publicable. |
| [api/GameApi.kt](docs/android-examples/api/GameApi.kt) | Transporte, autorización, alta y las cuatro rutas Game. |
| [model/GameModels.kt](docs/android-examples/model/GameModels.kt) | Lectura del contrato, UUID y cuerpo inmutable de partida. |
| [MainActivity.kt](docs/android-examples/MainActivity.kt) | Login, catálogo, perfil, botones de equipar y simular, y errores en pantalla. |

## 2. Origen HTTPS, encabezados y transporte

1. Solicita al backend el dominio HTTPS asignado en Railway y sustitúyelo en `ApiConfig.ORIGIN`. `https://<DOMINIO_HTTPS_DEL_BACKEND_RAILWAY>` es un marcador. No encontré una URL pública verificable en la configuración revisada. Usa el origen del **backend** sin `/app`, `/store`, fragmentos ni credenciales.
2. En `PUBLISHABLE_KEY`, pega la clave **publicable** activa del mismo entorno, que puede facilitar el administrador desde Medusa Admin. La clave identifica el acceso público a la tienda. La identidad se obtiene del JWT de cliente. Nunca uses una clave administrativa en esa constante.
3. Prueba `GET /health` para verificar el origen. El `200` comprueba conectividad. Después prueba el catálogo autenticado para comprobar que el despliegue incluye Game.

| Petición | `Content-Type: application/json` | `x-publishable-api-key` | `Authorization: Bearer …` |
| --- | --- | --- | --- |
| Salud | — | — | — |
| POST de registro de identidad y login | Sí | — | — |
| POST de Customer | Sí | Sí | Token de registro |
| GET de Game | — | Sí | JWT de login |
| POST de Game | Sí | Sí | JWT de login |

`GameApi` añade `Accept: application/json`, construye JSON UTF-8 y aplica 10 s de conexión y 15 s de lectura. Son límites de fases de E/S, no un límite total de la operación. La red corre en `Dispatchers.IO`; la Activity lanza las corrutinas con `lifecycleScope` y actualiza la pantalla en el hilo principal. La llamada bloqueante interna puede tardar hasta su timeout aunque se abandone la pantalla. Evita operaciones en paralelo desde los botones. Se conserva el código HTTP en `HttpFailure` y el encabezado `Retry-After` cuando existe. Un JSON malformado o incompleto genera `InvalidResponse`. Se rechazan redirecciones para no reenviar credenciales a otro destino. `/health` comprueba el estado y no necesita un cuerpo JSON.

## 3. Registro, login y sesión

Las cuentas son las mismas que en la tienda. Para una cuenta de pruebas existente, empieza por el login.

1. **Credenciales nuevas.** `POST /auth/customer/emailpass/register` con `{"email":"jugador@example.com","password":"<CONTRASEÑA_DE_PRUEBAS>"}`. Devuelve `200` con `{"token":"<JWT_DE_REGISTRO>"}`. La identidad ya puede existir aunque todavía falte el Customer.
2. **Completar Customer.** `POST /store/customers` usando el token de registro y la clave publicable, con `{"email":"jugador@example.com"}`. El `200` contiene `customer` y el código comprueba `customer.id`. Este es el fragmento usado por la app: `{"customer":{"id":"<ID_CUSTOMER>"}}`. Si falla este paso, revisa la respuesta y confirma si la identidad ya se creó antes de repetir el alta.
3. **Login.** `POST /auth/customer/emailpass` con los campos `email` y `password`. Devuelve `200` con `{"token":"<JWT_DE_CLIENTE>"}`. `GameApi.register()` realiza los tres pasos. `GameApi.login()` realiza el tercero.
4. **Comprobar sesión.** La Activity llama a `client.characters(jwt)` antes de activar la sesión. El Bearer de las rutas Game debe identificar a un Customer. Si la identidad existe y falta el Customer, Medusa documenta un flujo de alta usando el JWT de la identidad previamente autenticada. Coordina ese caso con el encargado del backend.
5. **Expiración y cierre.** Un `401` en Game limpia el JWT y devuelve al login. Tras reautenticar la misma cuenta se puede reenviar la partida pendiente. **Cerrar sesión** elimina JWT, catálogo, selección y perfil de la vista. La app no conserva la contraseña ni la escribe en Logcat.

Consulta el [registro oficial de clientes](https://docs.medusajs.com/resources/storefront-development/customers/register) y el [login oficial con JWT](https://docs.medusajs.com/resources/storefront-development/customers/login).

La demo conserva el JWT en memoria de la Activity. Si el producto necesita reabrir una sesión, cifra el JWT en almacenamiento interno, por ejemplo con **AES/GCM** y una clave generada en **Android Keystore**. Guarda únicamente el ciphertext y el IV aleatorio de cada cifrado, excluye ese archivo de copias de seguridad y borra el contenido al cerrar sesión. Si falla el descifrado o el JWT caduca, solicita login. SharedPreferences o DataStore sin cifrado no son almacenes de secretos. [Android Keystore y generación AES/GCM](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec).

## 4. Catálogo de personajes

**GET** `{ORIGEN}/store/game/characters` lleva Bearer de cliente y clave publicable. No lleva cuerpo. Un `200` devuelve todos los personajes activos. Ejemplo con el personaje inicial.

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

Llama a `client.characters(jwt)` dentro de la corrutina. La implementación completa está en [GameApi.kt](docs/android-examples/api/GameApi.kt). Usa `code` como identificador. Muestra ambos textos de habilidad y trata `description` como opcional. La Activity dibuja **Bloqueado** cuando `unlocked` es falso y solo habilita Equipar cuando es verdadero. `equipped` indica la selección. La lectura puede asignar el personaje inicial a un cliente nuevo.

**Prueba.** Inicia sesión, pulsa **Actualizar personajes** y compara con Postman. Si hay uno bloqueado comprueba que no aparezca su botón. `400` puede indicar clave publicable inválida, `401` sesión inválida y `404` falta del personaje inicial requerido.

## 5. Equipar personaje

**POST** `{ORIGEN}/store/game/characters/equip` lleva Bearer, clave publicable y `Content-Type: application/json`. El cuerpo solo acepta el código de 1 a 100 caracteres tras recortar espacios.

```json
{"character_code":"example-free-character"}
```

Respuesta `200`.

```json
{"equipped_character":"example-free-character"}
```

Llama a `client.equip(jwt, code)`. La Activity cambia la selección únicamente después de verificar la respuesta. Al abrir de nuevo, recupérala del catálogo o del perfil. Un personaje activo ajeno al inventario devuelve `400`; uno inexistente o inactivo devuelve `404`. También aplican los errores de clave, JWT y seed descritos en el catálogo.

**Prueba.** Pulsa **Equipar** en un personaje propio, consulta el catálogo de nuevo y confirma que sigue equipado. Con una cuenta autorizada puedes probar desde Postman que un personaje activo bloqueado es rechazado y que el inventario permanece igual.

## 6. Perfil y estadísticas

**GET** `{ORIGEN}/store/game/profile` lleva Bearer y clave publicable. No lleva cuerpo. Respuesta `200` de ejemplo tras una partida nueva en un perfil sin historial.

```json
{
  "total_runs": 1,
  "total_zombies_killed": 50,
  "best_run": 50,
  "total_playtime_seconds": 180,
  "equipped_character": "example-free-character",
  "owned_characters": ["example-free-character"]
}
```

`client.profile(jwt)` devuelve el modelo que presenta **Consultar estadísticas**. `best_run` es el máximo de eliminaciones en una partida. El tiempo total está en segundos. `equipped_character` admite `null` y `owned_characters` contiene códigos. Las cantidades comienzan en cero. Los errores esperados son `400` por clave, `401` por JWT y `404` si falta el personaje inicial requerido.

**Prueba.** Anota el perfil antes y después del registro. Si el POST ya se confirmó pero falla el perfil, repite solo `GET /store/game/profile`.

## 7. Registro de partidas e idempotencia

**POST** `{ORIGEN}/store/game/runs` lleva Bearer, clave publicable y JSON. El cuerpo acepta únicamente los cuatro campos mostrados. `run_id` es un UUID normalizado a minúsculas por el backend. Las eliminaciones deben ser enteros de 0 a 1 000 000 y la duración, enteros de 0 a 86 400 segundos. El código admite de 1 a 100 caracteres tras recortar espacios y debe pertenecer a un personaje activo propio.

```json
{
  "run_id": "b65b268f-8542-44a2-a5f4-a1b965ddcf20",
  "character_code": "example-free-character",
  "zombies_killed": 50,
  "duration_seconds": 180
}
```

Primera aceptación, `201`.

```json
{
  "created": true,
  "run": {
    "run_id": "b65b268f-8542-44a2-a5f4-a1b965ddcf20",
    "character_code": "example-free-character",
    "zombies_killed": 50,
    "duration_seconds": 180
  }
}
```

1. Genera una vez al comenzar la partida con `PendingRun.newId()`, que usa `UUID.randomUUID()`. Para una partida real, conserva ese ID y el personaje elegido, cuenta eliminaciones por evento y cronometra con una fuente monotónica como `SystemClock.elapsedRealtime()`.
2. Al finalizar crea `PendingRun.finish(id, code, kills = 50, seconds = 180)` para esta simulación. Guarda el JSON inmutable. Llama a `client.submit(jwt, pending)` en una corrutina.
3. Si el envío se interrumpe después de que Medusa guardó la partida, conserva exactamente el mismo UUID y JSON. **Reenviar la misma partida** envía ese objeto pendiente. El servidor devuelve `200`, `created: false` y el objeto `run` original si ya lo aceptó para ese cliente. Si aún no se guardó, devuelve `201` al aceptarlo. Con cualquiera de esas confirmaciones válidas, borra el pendiente y actualiza perfil.
4. Ante `400`, revisa clave, campos e inventario. Ante `401`, autentica la misma cuenta antes de reanudar. Ante `404`, comprueba el código, el catálogo y el seed. Conserva el pendiente si la respuesta es ambigua. Genera otro UUID solo cuando se juegue otra partida.

**Prueba.** Ejecuta la simulación para ver `201`. Para comprobar voluntariamente un duplicado, reenvía en Postman el mismo cuerpo y UUID con el mismo cliente. La demo libera el pendiente al recibir confirmación, por lo que su botón de reenvío solo aparece mientras hay una respuesta pendiente o fallida.

La demo conserva un envío pendiente en memoria de la Activity, ligado al correo exacto usado al iniciar sesión y al origen fijo de la demo. Rotar, recrear la Activity o cerrar la app pierde ese estado. En una integración real conserva el estado entre rotaciones con un ViewModel. Si necesitas sobrevivir al cierre del proceso, persiste el JSON atómicamente en almacenamiento interno antes del envío, vincúlalo al entorno y al ID estable de Customer verificado por el servidor, y bórralo al confirmar el acuse. Excluye el JWT y la contraseña de ese registro.

## 8. Compras y desbloqueo

El cliente compra la variante enlazada al personaje en la tienda con la misma cuenta. El backend verifica Customer, orden y captura neta suficiente, y registra el desbloqueo. Al entrar o regresar a la pantalla de personajes, llama a `client.characters(jwt)` como hace **Actualizar personajes**. Cuando llegue `unlocked: true`, habilita Equipar. Si hay una demora, permite refrescar tras una espera acotada. La aplicación no envía peticiones para conceder personajes. El checkout con un proveedor externo solo se considera verificado cuando existan pruebas de extremo a extremo de ese proveedor y entorno.


## 9. Ejecutar en emulador o dispositivo físico

1. **Emulador.** Abre **Tools → Device Manager → Create Virtual Device**, elige un teléfono y descarga una imagen con API igual o superior al mínimo del módulo. Inícialo y comprueba que su navegador abre la URL HTTPS y `/health`. El host especial `10.0.2.2` del Android Emulator apunta al loopback de la computadora para pruebas locales. No sustituye el dominio de Railway.
2. **Dispositivo físico.** Activa opciones de desarrollador y **Depuración USB**. Conecta un cable de datos, desbloquea el dispositivo y acepta la autorización de la computadora. Selecciona el equipo en el selector de dispositivos de Android Studio. Si no aparece, prueba `adb devices`, confirma la autorización y revisa cable y controladores.
3. Selecciona el módulo **app**, el dispositivo y **Run**. En la app pulsa **Comprobar /health**. Debe verse `HTTP 200`.
4. Inicia sesión con la cuenta de pruebas. Los personajes se cargan al validar el JWT. Pulsa **Equipar** en uno disponible y **Consultar estadísticas**. Anota la línea base.
5. En un entorno autorizado, pulsa **Simular partida de 50 zombis**. Espera `201` si es nueva y el incremento de una partida, 50 zombis y 180 segundos. Comprueba que el máximo se actualice cuando corresponda. Si el perfil falla después de confirmar la partida, pulsa **Consultar estadísticas**.
6. Abre **View → Tool Windows → Logcat**. Selecciona el dispositivo y el proceso de la app y filtra por `tag:BolilloApi`. Para un error HTTP, la demo registra el estado y la ruta. Identifica el método por el botón o el contrato, sin volcar el cuerpo ni los encabezados. Para un fallo local del cliente, observa también el mensaje en pantalla.

Guías oficiales de [dispositivos virtuales](https://developer.android.com/studio/run/managing-avds), [ejecución](https://developer.android.com/studio/run) y [red del emulador](https://developer.android.com/studio/run/emulator-networking-address).

## 10. Diagnóstico

Empieza con `/health` desde navegador y desde la app. Si responde, repite la ruta exacta en Postman con la misma clave y cuenta. Si Postman funciona, inspecciona el manifiesto, la URL, los encabezados y los modelos de Android. Si falla en ambos, revisa el entorno y documenta estado, ruta y hora.

### Estados HTTP

| Síntoma y causa probable | Diagnóstico y pasos | Mensaje y escalamiento |
| --- | --- | --- |
| **400**. Clave inválida, validación del cuerpo o personaje ajeno. | Repite catálogo con JWT válido. Si el GET falla, contrasta la clave. Si solo falla el POST, revisa `Content-Type`, límites, campos y propiedad. Usa el código exacto del catálogo. | «Revisa los datos o elige un personaje disponible». Corrige la petición en Android. Avisa a backend si falla la clave vigente o el inventario contradice el catálogo. |
| **401**. Credenciales rechazadas o token inválido, ausente o vencido. | En login comprueba correo, contraseña y entorno. En Game, revisa el prefijo `Bearer`, inicia sesión otra vez y confirma que la identidad es Customer. Repite la partida solo con la misma cuenta y UUID. | «Revisa las credenciales» para login, o «Vuelve a iniciar sesión». Escala si el JWT fresco de un Customer conocido falla también en Postman. |
| **403**. Denegación de proxy o control de acceso. | Identifica quién respondió y verifica origen, URL y cuenta. Game usa `400` para un personaje activo que no pertenece al jugador. | «El servicio rechazó el acceso». Backend revisa permisos del entorno si el POST correcto funciona en otro destino o falla de forma reproducible. |
| **404**. Ruta incorrecta, código inexistente/inactivo o falta del personaje inicial. | Comprueba método, ruta y SHA desplegado. Si salud responde pero falta la ruta, comprueba que el servicio publique Game. Si el mensaje menciona el personaje inicial, backend debe revisar el seed. | «Personaje o servicio no disponible». Corrige rutas o códigos en Android. Escala para seed o despliegue. |
| **409**. Conflicto general. | En alta comprueba si la identidad ya existe. En Game, un duplicado válido devuelve `200`. Si ves `409` en partidas, guarda el UUID y reproduce sin crear otro. | «La operación requiere revisión». Avisa a backend para un `409` inesperado de Game. |
| **422**. Rechazo de validación de otro flujo o intermediario. | Coteja el JSON crudo, método y ruta con el contrato. La validación Game conocida devuelve `400`. | «Revisa los datos de la solicitud». Escala si el cuerpo válido reproduce el `422`. |
| **429**. Límite de frecuencia de la infraestructura. | Respeta `Retry-After` si llega y bloquea pulsaciones repetidas. El contrato Game no fija una cuota. | «Demasiados intentos. Espera un momento». Escala si afecta uso normal. |
| **500**. Error interno. | Reproduce una vez con un caso conocido. Si fue un POST de partida, conserva el pendiente. Anota hora, estado y ruta. | «Ocurrió un error del servidor». Backend revisa logs, conexiones y migraciones. |
| **502 / 503**. Backend temporalmente indisponible o arrancando. | Consulta salud desde otro dispositivo. Confirma si hay un despliegue en curso y vuelve a probar tras una espera acotada. | «El servicio no está disponible por ahora». Backend revisa Railway si persiste. |

### Conectividad, Android y estado del jugador

| Síntoma y causa probable | Diagnóstico y pasos | Mensaje y escalamiento |
| --- | --- | --- |
| **Timeout**. La conexión falla o el servidor tarda. | Comprueba salud y la red. Si habías enviado una partida, la falta de respuesta es ambigua. Reenvía con el JSON y el UUID originales. | «No se recibió confirmación». Escala con tiempos y UUID si se repite con red estable. |
| **Sin Internet o DNS**. No hay estado HTTP. | Abre el origen en el navegador del mismo dispositivo. Revisa modo avión, conexión, DNS y dominio. Prueba otra red autorizada. | «Comprueba tu conexión». Si todos los clientes fallan contra ese dominio, avisa a backend. |
| **Certificado HTTPS**. La conexión TLS falla antes de HTTP. | Comprueba fecha, dominio, cadena de certificados y la misma URL en navegador. Mantén activo el verificador TLS del sistema. | «No se pudo verificar la conexión segura». Escala si falla el certificado del servicio. |
| **Origen equivocado**. La respuesta es HTML, una redirección o un error de DNS. | Usa el dominio del backend sin `/app` ni `/store`. Abre salud y comprueba el servicio en Railway. La demo rechaza redirecciones. | «Revisa la URL del servidor». Backend confirma el dominio si la configuración es dudosa. |
| **Localhost en emulador o equipo físico**. El cliente apunta a su propio dispositivo. | Para un servicio local, el Android Emulator usa `10.0.2.2`. En equipo físico usa HTTPS accesible desde el teléfono. Si el equipo habilita HTTP local, aísla ese cambio a un build debug y a un host concreto. La demo tal como se entrega exige HTTPS. | «El entorno de pruebas no es accesible». Si la máquina ofrece HTTPS y el dispositivo sigue sin acceso, revisa interfaz de red y firewall. |
| **Permiso de red**. El manifiesto fusionado no incluye `INTERNET`. | Abre **Merged Manifest**, añade el permiso como hijo de `manifest`, sincroniza y reinstala la app. No hay petición de permiso en tiempo de ejecución. | «La app necesita acceso a Internet». Corrige el proyecto Android. Escala solo si con permiso y red confirmados falla el servicio. |
| **JSON inválido o vacío**. Aparece `InvalidResponse` o un parseo fallido. | Inspecciona estado y tipo de contenido en Postman. Comprueba si llegó HTML y valida los nombres de campos. Salud no requiere JSON. Mantén cualquier partida pendiente hasta obtener un acuse válido. | «El servidor respondió con un formato inesperado». Corrige el origen en Android o escala si la respuesta Game incumple el contrato. |
| **Serialización**. El servidor devuelve `400` o faltan campos del modelo. | Compara el JSON del POST con el ejemplo. Envía enteros JSON y usa `JSONObject.put` para escapar textos. Comprueba campos requeridos, arrays y valores nulos. | «Revisa los datos enviados». Corrige DTO y JSON primero. Escala si una petición válida falla en Postman. |
| **Retrofit en una adaptación**. Error de URL, conversor o excepción HTTP. | La demo usa clases de plataforma. Si migras a Retrofit, usa base URL terminada en `/`, confirma que el conversor coincide con los DTO y distingue una respuesta HTTP de una `IOException`. Revisa el cuerpo en Postman. Desactiva logs de cuerpo en auth. | «No se pudo completar la solicitud». Corrige la integración Retrofit si Postman funciona. Escala por respuesta incompatible repetible. |
| **Clave publicable incorrecta**. Game devuelve `400` con JWT válido. | Comprueba encabezado `x-publishable-api-key`, entorno y clave activa. Reemplaza solo por la clave publicable correcta. | «Revisa la configuración del entorno». Escala al administrador de Medusa si se revocó o no está disponible. |
| **JWT vencido o de otro entorno**. Game devuelve `401`. | Vuelve al login, usa la URL y clave del mismo entorno y entra con la misma cuenta del pendiente. | «Tu sesión necesita renovarse». Escala si un JWT recién emitido para ese Customer también falla. |
| **Identidad sin Customer**. El registro entrega token y Game rechaza al usuario. | Comprueba que `POST /store/customers` devolvió `customer.id`, luego haz login y prueba catálogo otra vez. | «Completa el alta de tu cuenta». Backend ayuda si el alta quedó a medias. |
| **CORS en WebView**. Navegador embebido bloquea una llamada iniciada por JavaScript. | En DevTools revisa origen, preflight `OPTIONS` y encabezados. El cliente nativo `HttpURLConnection` no aplica la política CORS del navegador. Para WebView, el backend debe permitir el origen autorizado para Store/Auth. | «El contenido web no puede conectar». Si solo falla la WebView, avisa con el origen web exacto y el resultado del preflight. |
| **Compra aún bloqueada**. Puede faltar captura, evento o relación con variante. | Comprueba misma cuenta y entorno. Actualiza catálogo tras una espera acotada y confirma si el pago se capturó para una variante asociada. | «Estamos actualizando tu inventario». Escala a backend si persiste, con una referencia autorizada de orden por canal privado. |
| **Partida con resultado ambiguo**. Se pierde la respuesta o falla el perfil. | Si faltó el acuse del POST, conserva UUID y cuerpo. Si hubo acuse válido, consulta únicamente el perfil. Ante `400` o `404`, corrige la causa antes de reintentar. | «Partida pendiente de confirmar» o «Partida guardada, actualiza el perfil». Escala con ruta y UUID si no puedes conciliar el estado. |
| **Partida contabilizada dos veces**. Normalmente se generaron dos UUID. | Compara cliente, entorno, cuerpo y UUID. El mismo UUID debe devolver `201` y después `200`, con un solo incremento. | «La partida ya estaba guardada». Corrige el estado de reintento en Android. Escala si ambos envíos usaron el mismo UUID y cliente. |

Consulta la [configuración de seguridad de red de Android](https://developer.android.com/privacy-and-security/security-config).

Para GET permite, por ejemplo, hasta dos reintentos con espera creciente. Respeta `Retry-After`. Para POST de partidas aplica ese criterio únicamente con el cuerpo y UUID originales. En equipamiento consulta el catálogo tras un fallo ambiguo antes de enviar una nueva selección. En alta de cuenta comprueba qué etapa se completó antes de repetir. Envía al encargado método, ruta, hora y zona, estado HTTP, mensaje sanitizado, build, entorno, UUID si aplica y pasos para reproducir. Excluye credenciales, cuerpos de login y datos personales innecesarios.

## 11. Pruebas con Postman y Android

1. Importa la [colección Game](GAME_API.postman_collection.json). Selecciona un entorno privado con `base_url`, `publishable_key`, `customer_email`, `customer_password` y `character_code`. Deja `registration_token`, `customer_token` y `run_id` vacíos al comenzar. Para cuentas existentes empieza en **3. Iniciar sesión**. Usa los dos primeros pasos solo para un alta autorizada.
2. Consulta catálogo y perfil, equipa un personaje propio y vuelve a consultar. Para reproducir la simulación de Android, duplica las solicitudes 6 y 7 localmente y cambia ambos cuerpos a 50 zombis y 180 segundos. Si conservas los cuerpos de la colección original, los incrementos esperados serán 24 zombis y 318 segundos.
3. Con `run_id` vacío, envía el paso 6 y espera `201`. Repite el paso 7 con los mismos valores y espera `200`, `created: false` y la misma partida. El perfil debe sumar una vez. Vacía el UUID solo para otra partida.
4. Prueba un GET sin JWT (`401`), uno con JWT y sin clave (`400`), un POST con UUID inválido (`400`) y un código inexistente al equipar (`404`). Si tienes un personaje activo bloqueado, comprueba `400` al intentar equiparlo desde Postman.
5. Repite el flujo de app en emulador y dispositivo. Prueba apagar la red después de iniciar sesión, pulsar el botón de partida, reconectar y pulsar Reenviar sin cerrar la Activity. Para probar un JWT vencido de forma controlada, verifica el `401` en Postman con un valor inválido y comprueba en Android la recuperación cuando el entorno de pruebas invalide una sesión.
6. Registra estado, entorno, dispositivo y versión del build. Limpia las credenciales y el JWT del entorno de Postman. Limita las escrituras ficticias a un entorno y cuenta autorizados.

Se verificó el contrato contra las rutas, los modelos, los servicios, los workflows y la colección del repositorio. La prueba HTTP local del backend compilado verificó alta, login, catálogo, perfil, equipamiento, rechazo de JWT o clave ausentes y un envío de 50 zombis y 180 segundos. El primer envío devolvió 201 y el reenvío 200. El perfil aumentó una sola vez. Los archivos Kotlin todavía deben compilarse con Gradle y ejecutarse en emulador y dispositivo con el SDK del equipo. La conectividad de Railway también queda por confirmar con su origen público.

## 12. Seguridad

Usa HTTPS en producción y conserva las comprobaciones TLS del sistema. La app identifica al jugador con el JWT de cliente, y el backend valida propiedad y aplica el acceso a la base. `DATABASE_URL`, `JWT_SECRET`, credenciales de Redis y claves privadas quedan en Railway. Una clave publicable puede estar en la app y no reemplaza la autenticación. Evita tokens, contraseñas y datos privados en Logcat, informes, archivos de prueba y repositorios. Las eliminaciones y el tiempo son datos declarados por el cliente y no prueban por sí solos que una partida sea legítima.

## 13. Checklist final

- [ ] Proyecto Kotlin sincronizado y Activity ejecutada.
- [ ] Permiso INTERNET en el manifiesto fusionado.
- [ ] Origen HTTPS correcto y `/health` devuelve `200`.
- [ ] Clave publicable del mismo entorno.
- [ ] Login devuelve JWT y el registro de pruebas crea Customer.
- [ ] Catálogo muestra propiedad y permite equipar un personaje propio.
- [ ] Personaje bloqueado se rechaza y no cambia el inventario.
- [ ] Partida nueva devuelve `201` y el perfil sube una vez.
- [ ] Mismo cuerpo y UUID devuelven `200` sin duplicar estadísticas.
- [ ] Red, JSON, `400` y `401` se gestionan sin bloquear la interfaz.
- [ ] Flujo comprobado en emulador, dispositivo y Logcat sin secretos.
