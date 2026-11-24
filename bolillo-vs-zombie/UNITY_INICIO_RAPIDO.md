# Bolillo vs Zombie · Inicio rápido en Unity

El objetivo inicial es ver `HTTP 200` desde Unity en la ruta de salud del backend Railway. Continúa con el catálogo para verificar la cuenta y la clave publicable.

## Primera petición

1. Obtén del encargado el **origen HTTPS del backend**, la **clave publicable del mismo entorno** y acceso a **una cuenta de cliente de pruebas**. El origen se representa aquí como `https://<DOMINIO_HTTPS_DEL_BACKEND_RAILWAY>`. Sustituye todo el marcador. [URL y encabezados](GUIA_COMPLETA_UNITY_BACKEND.md#3-url-encabezados-y-credenciales).
2. Abre con Unity Hub el proyecto del equipo y copia [Scripts](docs/unity-examples/Scripts) bajo `Assets/`. En una escena nueva crea un GameObject vacío llamado **BackendDemo**.
3. Agrega `GameApiClient`, `GameAuth`, `GameSession` y `GameDemo` con **Add Component**. En **Game Api Client** pon el origen en **Base Url** y la clave en **Publishable Key**. Conserva el timeout de 15 segundos.
4. Arrastra **BackendDemo** a los campos **Api** de **Game Auth** y **Game Session**. En **Game Session** asígnalo también a **Auth**. En **Game Demo** asígnalo a **Api**, **Auth** y **Game**. [Escena e Inspector](GUIA_COMPLETA_UNITY_BACKEND.md#10-escena-mínima-en-unity).
5. Pulsa **Play**, abre la pestaña **Game** y presiona **Comprobar /health**. Espera `HTTP 200` en pantalla y en Console. Este paso funciona con la URL sola.

## Primera consulta autenticada

- Introduce las credenciales de prueba y pulsa **Iniciar sesión**. El ejemplo recibe el JWT y lo mantiene en memoria. [Registro y login](GUIA_COMPLETA_UNITY_BACKEND.md#5-registro-y-login).
- Pulsa **Consultar personajes**. El catálogo confirma JWT, clave publicable y disponibilidad de Game. Si tienes otro personaje propio, usa su botón **Equipar**. [Catálogo y equipamiento](GUIA_COMPLETA_UNITY_BACKEND.md#6-catálogo-y-equipamiento).
- En un entorno autorizado para escribir datos ficticios, pulsa **Consultar estadísticas** y luego **Simular partida**. El total sube en una partida y tres zombis. Ante una interrupción, pulsa **Reenviar la misma partida** para conservar el UUID y el cuerpo. [Partidas y reintentos](GUIA_COMPLETA_UNITY_BACKEND.md#7-partidas-y-reintentos).

Si falla salud, revisa URL, red y HTTPS. Si salud pasa y Game devuelve `401`, renueva el login. Un `400` en catálogo con JWT válido suele indicar una clave publicable ausente o incorrecta. Para WebGL, revisa CORS desde el dominio del build. [Diagnóstico](GUIA_COMPLETA_UNITY_BACKEND.md#11-diagnóstico-y-soluciones) · [Pruebas con Postman](GUIA_COMPLETA_UNITY_BACKEND.md#12-pruebas-con-postman).

Los scripts se compilaron contra Unity **6000.6.0f1**. Completa las pruebas de escena y plataforma siguiendo el [checklist](GUIA_COMPLETA_UNITY_BACKEND.md#14-checklist-de-entrega).
