# Bolillo vs Zombie · API REST para Unity

Unity usa la API REST de Medusa 2.21.2 y las mismas cuentas de cliente que la tienda. Usa `http://127.0.0.1:9000` para pruebas en la máquina del backend y la URL HTTPS asignada al backend para otros entornos. La [colección Postman](GAME_API.postman_collection.json) permite probar el flujo sin Unity.

## Autenticación

1. Para una cuenta nueva, envía `POST /auth/customer/emailpass/register` con `Content-Type: application/json` y un cuerpo con `email` y `password`. Recibirás `200` con `{"token":"<JWT_DE_REGISTRO>"}`.
2. Completa el alta con `POST /store/customers`, el JWT de registro como Bearer, la clave publicable del entorno y un cuerpo `{"email":"jugador@example.com"}`. La respuesta `200` contiene `customer`.
3. Para iniciar sesión con una cuenta existente o recién creada, envía `POST /auth/customer/emailpass` con los mismos campos en JSON. Usa el `token` de la respuesta `200` como JWT de cliente para las peticiones siguientes.

Ejemplo de inicio de sesión. Los valores son marcadores.

```http
POST /auth/customer/emailpass
Content-Type: application/json

{"email":"jugador@example.com","password":"<CONTRASEÑA_DE_PRUEBA>"}
```

En todas las rutas Game envía `Authorization: Bearer <JWT_DE_CLIENTE>` y `x-publishable-api-key: <CLAVE_PUBLICABLE_DEL_ENTORNO>`. En los POST añade `Content-Type: application/json`. Medusa toma el cliente del JWT. Un JWT ausente, inválido o vencido devuelve `401`; solicita un nuevo inicio de sesión si la sesión expiró. Un alta o login rechazado debe mostrar el mensaje de Medusa y permitir corregir las credenciales. Una clave publicable ausente, inválida o revocada devuelve `400`; revisa la configuración del entorno. El caso usual de JWT inválido devuelve `{"message":"Unauthorized"}`. Mantén la contraseña y el JWT fuera de logs, repositorios y colecciones compartidas.

## `GET /store/game/profile`

Envía Bearer y clave publicable. Cuerpo vacío.

```http
GET /store/game/profile
Authorization: Bearer <JWT_DE_CLIENTE>
x-publishable-api-key: <CLAVE_PUBLICABLE>
```

Respuesta `200 OK` de ejemplo tras registrar una partida.

```json
{
  "total_runs": 1,
  "total_zombies_killed": 24,
  "best_run": 24,
  "best_coins_collected": 120,
  "total_playtime_seconds": 318,
  "equipped_character": "example-free-character",
  "owned_characters": ["example-free-character"]
}
```

`best_run` es el máximo de eliminaciones en una partida. `best_coins_collected` es el mayor total de monedas enviado en una victoria de la cuenta. Devuelve `null` si aún no hay un puntaje de monedas y `0` si el único récord registrado es una victoria sin monedas. Las demás estadísticas numéricas empiezan en cero. `owned_characters` contiene códigos, y `equipped_character` puede ser `null` en el contrato. Errores esperados: `400` por clave publicable, `401` por JWT, `404` si falta el personaje inicial activo requerido.

## `GET /store/game/characters`

Envía Bearer y clave publicable. Cuerpo vacío.

```http
GET /store/game/characters
Authorization: Bearer <JWT_DE_CLIENTE>
x-publishable-api-key: <CLAVE_PUBLICABLE>
```

Respuesta `200 OK`. Cada entrada representa un personaje activo. Los textos dependen del catálogo y `description` admite `null`.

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

Usa `unlocked` para habilitar la selección y `equipped` para indicar la selección actual. El backend asigna el personaje gratuito si el cliente aún carece de él. Errores esperados: `400` por clave publicable, `401` por JWT, `404` si falta el personaje inicial activo requerido.

## `POST /store/game/runs`

Envía Bearer, clave publicable y JSON. `run_id` es un UUID. `zombies_killed` admite enteros de 0 a 1 000 000 y `duration_seconds` admite enteros de 0 a 86 400. `character_code` es el código del personaje usado, con 1 a 100 caracteres después de quitar espacios en los extremos. Debe estar activo y pertenecer al cliente. El cuerpo solo admite los campos del ejemplo.

`coins_collected` es opcional y admite enteros de 0 a 2 147 483 647. En una victoria, envía `TotalCoinsCollected`, incluidas las monedas gastadas. Una victoria sin monedas envía `0`. Para una derrota, omite el campo. La respuesta devuelve `run.coins_collected: null` cuando se omite o cuando la partida es anterior a este campo.

```http
POST /store/game/runs
Authorization: Bearer <JWT_DE_CLIENTE>
x-publishable-api-key: <CLAVE_PUBLICABLE>
Content-Type: application/json

{"run_id":"b65b268f-8542-44a2-a5f4-a1b965ddcf20","character_code":"example-free-character","zombies_killed":24,"duration_seconds":318,"coins_collected":120}
```

Primera petición aceptada, `201 Created`.

```json
{
  "created": true,
  "run": {
    "run_id": "b65b268f-8542-44a2-a5f4-a1b965ddcf20",
    "character_code": "example-free-character",
    "zombies_killed": 24,
    "coins_collected": 120,
    "duration_seconds": 318
  }
}
```

Una repetición válida del mismo UUID por el mismo cliente devuelve `200 OK`, `created: false` y el objeto `run` original, sin volver a sumar estadísticas. Errores esperados: `400` por clave publicable, cuerpo inválido o personaje ajeno al inventario, `401` por JWT y `404` por código inexistente, inactivo o falta del personaje inicial requerido.

## `POST /store/game/characters/equip`

Envía Bearer, clave publicable y JSON. El cuerpo solo acepta `character_code`, con 1 a 100 caracteres después de quitar espacios en los extremos.

```http
POST /store/game/characters/equip
Authorization: Bearer <JWT_DE_CLIENTE>
x-publishable-api-key: <CLAVE_PUBLICABLE>
Content-Type: application/json

{"character_code":"example-free-character"}
```

Respuesta `200 OK`.

```json
{"equipped_character":"example-free-character"}
```

Errores esperados: `400` por clave publicable, cuerpo inválido o personaje sin adquirir, `401` por JWT y `404` por personaje inexistente, inactivo o falta del personaje inicial requerido.

## Flujo en Unity

1. Inicia sesión y conserva el JWT para las peticiones de la sesión.
2. Consulta el catálogo y permite elegir entre personajes con `unlocked: true`. Envía la selección a equipamiento.
3. Juega con el personaje seleccionado. Unity ejecuta las habilidades y registra las eliminaciones y la duración en segundos de la partida.
4. Al terminar, genera un UUID nuevo y guarda el UUID junto con el cuerpo pendiente. Envía el resultado a `POST /store/game/runs`.
5. Si hay un timeout, un fallo de red o un error temporal, reenvía **el mismo cuerpo con el mismo `run_id`**. Trata tanto `201` como `200` de repetición como confirmación. Tras un `401`, vuelve a autenticar al mismo jugador antes de reintentar.
6. Consulta el perfil para mostrar las estadísticas consolidadas.

## Compras

El desbloqueo es asíncrono y ocurre en Medusa al comprobar el cliente de la orden, las variantes y que la captura neta cubra el total. Unity consulta de nuevo el catálogo y el perfil tras el pago para mostrar la propiedad actualizada. Si el evento todavía se está procesando, puede refrescar la vista con un número acotado de reintentos. La API pública permite consultar y equipar personajes adquiridos.
