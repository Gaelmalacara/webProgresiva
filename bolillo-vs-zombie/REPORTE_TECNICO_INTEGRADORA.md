# Reporte técnico de Integradora · Bolillo vs Zombie

Universidad Tecnológica de Morelia · Revisión documental del 7 de diciembre de 2026

## Resumen ejecutivo

Bolillo vs Zombie reúne un sitio de presentación del videojuego, una tienda web con catálogo de skins y un backend de comercio que también administra el progreso de jugadores. La portada, la galería, el prerregistro, el catálogo, las cuentas y los endpoints Game existen en el código. La aplicación está preparada para instalarse como PWA y guardar algunas páginas públicas en el navegador. El repositorio incluye clientes de ejemplo para Unity y Android.

La revisión corresponde al checkout abierto en el IDE, `webProgresiva/bolillo-vs-zombie`, con HEAD `7e9bee1` y árbol inicialmente limpio. Se inspeccionaron archivos fuente, configuración versionada, migraciones y documentación. Esta revisión fue estática. La matriz distingue los resultados históricos documentados de las comprobaciones que siguen pendientes.

**Estados.** **IMPLEMENTADO** indica que existe una ruta de ejecución en el código. **PARCIAL** identifica una capacidad con un tramo implementado y otro pendiente de integración. **PENDIENTE** se aplica a una tarea o evidencia por completar. **NO VERIFICADO** indica que hace falta observar el comportamiento de un entorno. En las rutas abreviadas, **SF** significa `apps/storefront` y **BE** significa `apps/backend`. Las rutas restantes son relativas a la raíz del repositorio.

## 1. Descripción general

El sitio presenta el universo del juego mediante su portada y su galería de personajes, escenarios y objetos. Centraliza el acceso anticipado, la consulta de skins y los datos del jugador. El problema que atiende es la dispersión entre la promoción del juego, la gestión de cuentas y el seguimiento del progreso. El público objetivo se infiere del contenido en español y de las funciones visibles: personas interesadas en el juego y jugadores registrados. El personal administrador dispone de herramientas para revisar prerregistros, actividad y datos de prueba. Evidencia en `SF/src/app/[countryCode]/(main)/page.tsx`, `arte/page.tsx` y `nosotros/page.tsx` del mismo segmento y `BE/src/admin/routes/`.

La web y los ejemplos de juego comparten cuentas de cliente Medusa. La web usa el backend para consultar comercio, registrar interés y obtener datos Game. Los ejemplos de Unity usan la API para autenticación, catálogo, equipamiento, partidas y estadísticas. El repositorio ofrece contratos y código de integración, con validación del videojuego completo pendiente. Evidencia en `SF/src/lib/data/{customer,early-access,game,cart}.ts` y `docs/unity-examples/Scripts/`.

## 2. Tecnologías

| Capa | Tecnología declarada y papel | Archivo |
|---|---|---|
| Monorepo | npm workspaces `apps/**`, excluyendo el servidor generado de Medusa. Node.js ≥22.22.0. npm 11.6.1 declarado en ambas apps y lockfile npm en raíz | `package.json`, `package-lock.json`, `{SF,BE}/package.json` |
| Orquestación | Turborepo ^2.0.14, tareas de desarrollo, compilación, arranque y comprobaciones | `package.json`, `turbo.json` |
| Web | Next.js 15.5.24 con App Router, React y React DOM 19.0.5, TypeScript ^5.3.2 y Tailwind CSS ^3.0.23 | `SF/package.json`, `SF/next.config.js`, `SF/tailwind.config.js`, `SF/src/app/` |
| Componentes y búsqueda | Headless UI ^2.2.0, Radix, Medusa SDK y adaptador InstantSearch 2.21.2, InstantSearch.js 4.113.0, React InstantSearch ^7.46.0 | `SF/package.json`, `SF/src/lib/search-client.ts` |
| Backend y Admin | Medusa, framework, CLI y Admin SDK 2.21.2. TypeScript ^5.6.2, Zod 4.2.0, Medusa UI 4.2.6, React ^18.3.1, Vite ^7.3.6, TanStack Query 5.64.2 | `BE/package.json`, `BE/medusa-config.ts` |
| Datos | PostgreSQL mediante `DATABASE_URL`. Redis en producción para eventos, workflows, caché y bloqueos | `BE/medusa-config.ts`, `DEPLOYMENT.md` |
| Calidad | ESLint, Prettier, Jest ^29.7.0, SWC y verificadores TypeScript | `eslint.config.ts`, `BE/jest.config.js`, `BE/package.json`, `BE/src/modules/game/scripts/` |
| PWA y ejemplos | Service Worker en JavaScript, Web App Manifest en JSON, ejemplo Unity en C# y ejemplo Android en Kotlin | `SF/public/`, `docs/unity-examples/`, `docs/android-examples/` |

Las versiones con `^` son rangos declarados en los manifiestos. El lockfile fija la resolución de dependencias para instalaciones reproducibles con `npm ci`.

## 3. Arquitectura

Las líneas continuas representan llamadas o mecanismos localizados en el código. Las líneas discontinuas representan opciones o destinos descritos por configuración o documentación, cuya operación en un entorno queda por comprobar.

```mermaid
flowchart LR
    U["Navegador"] --> W["Next.js · storefront"]
    U --> SW["Service worker y Cache Storage"]
    W --> B["Medusa · Store API y Auth"]
    U -->|"Eventos de navegación"| B
    G["Ejemplo Unity / Android"] -->|"JWT y Store API"| B
    A["Medusa Admin"] --> M["Medusa · Admin API"]
    B --> C["Comercio, Game y Analytics"]
    M --> C
    C -->|"Persistencia declarada por modelos"| P["PostgreSQL"]
    W --> I["Recursos estáticos del storefront"]
    P -.-> S["Supabase · destino histórico"]
    C -.-> R["Redis · producción"]
    W -.-> X["Stripe y hosts S3 · configuración opcional"]
    H["Railway"] -.-> W
    H -.-> B
```

- **Frontend.** El App Router organiza páginas y acciones de servidor. `SF/src/lib/config.ts` configura el SDK de Medusa con URL y clave publicable. `SF/src/middleware.ts` deriva la región y redirige al prefijo de país.
- **Identidad.** Las acciones de cuenta usan el proveedor `emailpass`. La web conserva el JWT en cookie HTTP-only y lo envía como Bearer cuando corresponde. Los ejemplos Unity usan el JWT en sus solicitudes a Game. Los endpoints de cliente y administrador distinguen el tipo de actor y aceptan sesión o Bearer según `BE/src/api/middlewares.ts`. Evidencia adicional en `SF/src/lib/data/{customer,cookies}.ts` y `docs/unity-examples/Scripts/Auth/GameAuth.cs`.
- **Comercio y módulos propios.** Medusa aporta catálogo, regiones, pedidos, pagos y clientes. Game y Analytics se registran en `BE/medusa-config.ts`. Las rutas invocan servicios y workflows para leer y modificar datos. Admin monta vistas de Analytics, acceso anticipado y pruebas Game en `BE/src/admin/routes/`.
- **Imágenes.** El sitio incluye recursos locales en `SF/public/images/` y `SF/public/pwa/`. Next permite ciertos orígenes S3 y un patrón opcional de Medusa Cloud. La configuración de imágenes no acredita que exista un bucket ni que las imágenes de productos estén alojadas allí. Véase `SF/next.config.js` y la sección 9.

## 4. Requerimientos

### Funcionales

| ID | Descripción | Implementación | Estado | Evidencia |
|---|---|---|---|---|
| RF-01 | Presentar el videojuego y el equipo | Portada con accesos, galería de arte y página de equipo | IMPLEMENTADO | `SF/src/app/[countryCode]/(main)/{page.tsx,arte/page.tsx,nosotros/page.tsx}` |
| RF-02 | Crear cuenta e iniciar sesión | Vistas de cuenta, acciones del SDK y cookie de autenticación | IMPLEMENTADO | `SF/src/lib/data/{customer,cookies}.ts`, `SF/src/modules/account/` |
| RF-03 | Prerregistrar al cliente | Invitado va al formulario de alta. Cliente autenticado envía el registro, con aviso de éxito, duplicado o error | IMPLEMENTADO | `SF/src/modules/home/components/early-access-button/index.tsx`, `SF/src/lib/data/early-access.ts`, `BE/src/api/store/early-access/route.ts` |
| RF-04 | Mostrar skins y el estado de posesión | Catálogo para invitado y vista identificada para cliente | IMPLEMENTADO | `SF/src/app/[countryCode]/(main)/store/page.tsx`, `SF/src/lib/data/game.ts` |
| RF-05 | Reclamar una skin | Acción autenticada envía el código al módulo Game y registra la propiedad idempotente | IMPLEMENTADO | `SF/src/lib/data/skin-shop-actions.ts`, `BE/src/modules/game/service.ts` |
| RF-06 | Consultar productos y comprar | Rutas de productos, categorías, colecciones, carrito, checkout y confirmación, con pago real pendiente de comprobar | PARCIAL | `SF/src/app/[countryCode]/`, `SF/src/lib/data/{products,cart,payment,orders}.ts`, `DEPLOYMENT.md` |
| RF-07 | Mostrar perfil y pedidos | Cuenta con resumen Game, perfil, historial y detalle de pedido | IMPLEMENTADO | `SF/src/app/[countryCode]/(main)/account/@dashboard/`, `SF/src/lib/data/{game,orders}.ts` |
| RF-08 | Medir uso y consultar prerregistros | Eventos de navegador, agregación y páginas Admin | IMPLEMENTADO | `SF/src/modules/analytics/`, `BE/src/modules/analytics/`, `BE/src/admin/routes/{analytics,early-access}/` |
| RF-09 | Consultar contenido público sin red | Preparación de HTML de invitado y recursos públicos, con prueba de navegador pendiente | PARCIAL | `SF/public/sw.js`, `SF/src/app/register-service-worker.tsx` |
| RF-10 | Instalar la aplicación web | Manifest, iconos y capturas declaradas. Falta evidencia de instalación | PARCIAL | `SF/public/manifest.webmanifest`, `SF/public/pwa/`, `SF/src/app/layout.tsx` |

### No funcionales

| ID | Descripción | Implementación | Estado | Evidencia |
|---|---|---|---|---|
| RNF-01 | Adaptar interfaz a pantalla | Clases responsivas y tamaños adaptativos. Validación visual multidispositivo pendiente | IMPLEMENTADO | `SF/src/modules/home/components/hero/index.tsx`, `SF/src/modules/layout/templates/nav/index.tsx` |
| RNF-02 | Facilitar interacción accesible | Semántica, anuncios de estado y foco visible en componentes. Conformidad global pendiente de auditoría | PARCIAL | `SF/src/modules/home/components/early-access-button/index.tsx`, `SF/src/modules/layout/templates/nav/index.tsx` |
| RNF-03 | Restringir operaciones por actor | Autenticación, validación de payload, lista de administradores y restricciones de escritura de prueba | IMPLEMENTADO | `BE/src/api/middlewares.ts`, `BE/src/lib/game-test-access.ts` |
| RNF-04 | Evitar duplicados de negocio | Claves únicas y recuperación del registro existente para partidas, inventario y prerregistro | IMPLEMENTADO | `BE/src/modules/{game,analytics}/service.ts`, migraciones de ambos módulos |
| RNF-05 | Limitar contenido privado en caché | Preparación explícita sin credenciales y lista de páginas y recursos públicos | IMPLEMENTADO | `SF/public/sw.js` |
| RNF-06 | Separar entornos y validar arranque | Revisión de variables de producción y Redis obligatorio para backend productivo | IMPLEMENTADO | `BE/scripts/validate-production-env.js`, `SF/check-production-env.js`, `BE/medusa-config.ts` |
| RNF-07 | Medir disponibilidad y rendimiento | Sin mediciones reproducibles de latencia, disponibilidad o carga en esta revisión | NO VERIFICADO | `DEPLOYMENT.md`, `BE/instrumentation.ts` |
| RNF-08 | Completar evidencias de instalación y accesibilidad | Matriz por dispositivo, auditoría y capturas nuevas por levantar | PENDIENTE | `SF/public/manifest.webmanifest`, checklist de la sección 14 |

## 5. Navegación y diseño

En la tabla, `/:país` representa el segmento dinámico `[countryCode]`. `SF/src/middleware.ts` resuelve la región ante una entrada sin prefijo. La composición de navegación principal está en `SF/src/modules/layout/templates/{nav,footer}/index.tsx`.

| URL | Función | Página dentro de `SF/src/app/[countryCode]/` |
|---|---|---|
| `/:país` | Portada, accesos a tienda, arte, equipo y prerregistro | `(main)/page.tsx` |
| `/:país/arte` | Galería de recursos gráficos del juego | `(main)/arte/page.tsx` |
| `/:país/nosotros` | Presentación del equipo | `(main)/nosotros/page.tsx` |
| `/:país/store` | Tienda de skins Game | `(main)/store/page.tsx` |
| `/:país/products/:handle` | Ficha de producto y selección de variante | `(main)/products/[handle]/page.tsx` |
| `/:país/categories/…`, `/:país/collections/:handle` | Listados de comercio por agrupación | `(main)/categories/[...category]/page.tsx`, `(main)/collections/[handle]/page.tsx` |
| `/:país/account`, `?view=register` | Panel o ingreso y registro según sesión | `(main)/account/@dashboard/page.tsx`, `(main)/account/@login/page.tsx` |
| `/:país/account/profile`, `/account/orders`, `/account/orders/details/:id` | Perfil, pedidos y detalle, todos con el prefijo de país | `(main)/account/@dashboard/{profile,orders,orders/details/[id]}/page.tsx` |
| `/:país/verify-account` | Pantalla del flujo de verificación de cuenta | `(main)/verify-account/page.tsx` |
| `/:país/cart`, `/:país/checkout` | Revisión de carrito y proceso de compra | `(main)/cart/page.tsx`, `(checkout)/checkout/page.tsx` |
| `/:país/order/:id/confirmed` | Confirmación de pedido | `(main)/order/[id]/confirmed/page.tsx` |
| `/:país/order/:id/transfer/:token` y sufijos `/accept`, `/decline` | Acceso mediante enlace de transferencia y sus resultados | `(main)/order/[id]/transfer/[token]/` |

```mermaid
flowchart TD
  R["/"] --> H["/:país · inicio"]
  H --> AR["Arte"]
  H --> N["Nosotros"]
  H --> S["Tienda de skins"]
  H --> A["Cuenta"]
  H --> P["Prerregistro"]
  P -->|"Invitado"| A
  P -->|"Cliente autenticado"| E["Confirmación de prerregistro"]
  S -->|"Reclamo autenticado"| I["Inventario del jugador"]
  A --> F["Perfil y resumen Game"]
  A --> O["Pedidos y detalle"]
  G["Categorías y colecciones"] --> D["Ficha de producto"]
  D --> C["Carrito"]
  C --> K["Checkout"]
  K --> Q["Pedido confirmado"]
```

Las categorías y las colecciones se muestran como rutas de comercio existentes, sin inferir un enlace directo desde la tienda de skins. En la revisión de archivos versionados no se localizaron wireframes, archivos Figma ni mockups de interfaz identificados como tales. El manifest declara dos imágenes de portada en `SF/public/pwa/screenshot-desktop.png` y `SF/public/pwa/screenshot-mobile.png`. La evidencia del diseño final debe levantarse en el storefront ejecutado, registrando revisión, URL, tamaño de pantalla y estado de sesión. En local, el script de desarrollo de `SF/package.json` usa el puerto 8000.

## 6. PWA y service worker

El layout raíz monta `RegisterServiceWorker`. En un navegador compatible, el componente registra `/sw.js`, espera un worker activo y envía el mensaje de preparación cuando detecta un prefijo de dos letras y conectividad. Reintenta con un cambio de controlador o al recuperar conexión. El registro programado está **IMPLEMENTADO** y su activación observada está **NO VERIFICADA**.

Fragmento de `SF/src/app/register-service-worker.tsx`:

```ts
workers.register("/sw.js").then(() => workers.ready).then((registration) => {
  prepare(registration.active)
}).catch((error: unknown) => {
  console.warn("No se pudo registrar el service worker", error)
})
```

Fragmentos de `SF/public/sw.js`:

```js
const CACHE_PREFIX = "bolillo-pwa-"
const CACHE_NAME = `${CACHE_PREFIX}v2`
const OFFLINE_PAGE = "/offline.html"
const PUBLIC_PAGES = ["", "/arte", "/nosotros", "/store"]
```

```js
const response = await fetch(path, {
  credentials: "omit",
  cache: "no-store",
  headers: { Accept: "text/html" },
})
```

- **Instalación y activación.** Precarga `/offline.html`; ejecuta `skipWaiting()` y posteriormente `clients.claim()`. Elimina las versiones anteriores cuyo nombre comparte el prefijo `bolillo-pwa-`.
- **Preparación por región.** Guarda HTML público para inicio, arte, equipo y tienda. Requiere respuesta exitosa, sin redirección y de tipo HTML. Extrae referencias a recursos locales en `/_next/static/`, `/images/`, `/pwa/` y `/favicon.ico`. Guarda el recurso si falta en caché y responde correctamente. Si prepara el inicio, también guarda un redirect de `/` hacia el prefijo regional.
- **Navegación.** Aplica red primero para GET de navegación del mismo origen, excluyendo `/api`. Ante error de red busca por ruta en caché y luego sirve `offline.html`. Ante HTTP 5xx busca la ruta guardada y, si falta, devuelve el 5xx. Las respuestas menores de 500 se devuelven tal cual.
- **Recursos.** Para recursos públicos, busca primero en caché y recurre a red al fallar la búsqueda. Esa rama no almacena automáticamente la respuesta obtenida de red. La preparación por HTML puede omitir dependencias cargadas dinámicamente, imágenes externas o datos de transición del App Router.
- **Alcance esperado.** Las páginas preparadas pueden mostrar su HTML de invitado y los recursos guardados. Cuenta, prerregistro, reclamos, pedidos, pagos, datos actualizados y acciones de servidor dependen de red. Probar recarga directa y navegación interna por separado. El archivo `SF/public/offline.html` cubre la degradación cuando una ruta no está guardada.

**Capturas con DevTools.**

1. Abrir el storefront por HTTPS o localhost con un perfil de pruebas. En **Application → Service Workers**, comprobar el origen, estado activado y página controlada. Mantener desactivado **Bypass for network** y capturar el panel.
2. Visitar el inicio regional en línea y esperar la preparación. En **Application → Cache Storage**, refrescar la lista y abrir `bolillo-pwa-v2`. Capturar `/offline.html`, rutas regionales, entrada raíz y recursos que realmente aparezcan. Registrar las entradas ausentes.
3. Seleccionar **Offline** en **Network** o en **Service Workers** y recargar normalmente una ruta preparada. Capturar la página y el indicador Offline. Repetir con `/`, arte, equipo y tienda. Probar los enlaces internos y documentar diferencias con la recarga directa.
4. Abrir una ruta no preparada, por ejemplo `/:país/account`, mediante navegación completa y capturar la página de contingencia o el error observado. Repetir con un perfil o sesión de prueba controlada y comprobar que Cache Storage conserva HTML de invitado.
5. Restaurar la red y comprobar la recuperación. Con un perfil limpio, simular pérdida de conexión antes de la preparación y registrar el comportamiento inicial. Anotar navegador, versión, origen, revisión y orden de pasos.

## 7. Manifest e instalación

Contenido seleccionado de `SF/public/manifest.webmanifest`, enlazado por `SF/src/app/layout.tsx`:

```json
{
  "id": "/",
  "name": "Bolillo vs Zombis",
  "short_name": "Bolillo vs Zombis",
  "lang": "es",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "theme_color": "#171a16",
  "background_color": "#171a16",
  "icons": [
    { "src": "/pwa/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/pwa/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/pwa/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

`name` y `short_name` identifican la aplicación y su etiqueta compacta. `id` identifica la instalación y `scope` delimita las rutas de la aplicación al mismo sitio. `start_url` abre la raíz, desde donde el middleware gestiona la región en línea. `standalone` solicita una ventana independiente. `theme_color` establece el color de interfaz aplicable y `background_color` el fondo inicial. Hay iconos de 192 y 512 píxeles, más una variante adaptable a máscaras. El manifest también declara una captura horizontal de 1280×800 y una vertical de 412×892. Los PNG están versionados en `SF/public/pwa/`.

- **Escritorio.** En Chromium, revisar **Application → Manifest**, comprobar iconos, capturas y diagnósticos. Si aparece la opción de instalar en la barra o el menú, capturar el diálogo, instalar y abrir desde el acceso creado. Capturar la ventana independiente y la ruta inicial.
- **Móvil.** En Android, abrir el sitio HTTPS en Chrome y revisar **Instalar aplicación** o **Añadir a pantalla de inicio**. En iOS, abrir en Safari y usar **Compartir → Añadir a pantalla de inicio** cuando esté disponible. Capturar el diálogo, el icono y el arranque. Registrar plataforma y versión, y distinguir el acceso directo de la ejecución independiente observada.
- **Estado.** Manifest e iconos **IMPLEMENTADOS**. Detección por navegador, instalación y arranque en ambos formatos **NO VERIFICADOS**. Las capturas de portada incluidas en el manifest documentan la presentación de instalación, con evidencia de instalación real pendiente.


## 8. Backend y API

Medusa descubre los handlers bajo `BE/src/api/`. En la tabla, cliente y admin requieren sesión o token Bearer del actor correspondiente. Admin Game añade lista de IDs autorizados y, para POST, habilitación de escrituras. Store público permite acceso de invitado y usa el contexto de clave publicable del Store API. Véanse `BE/src/api/middlewares.ts` y `BE/src/lib/game-test-access.ts`. En la columna de implementación, las rutas se resuelven bajo `BE/src/api/`, salvo donde se indica SF.

| Método | Ruta | Función | Acceso | Implementación |
|---|---|---|---|---|
| GET | `/store/custom` | Respuesta de ejemplo 200 | Store público | `store/custom/route.ts` |
| GET | `/admin/custom` | Respuesta de ejemplo 200 | Admin estándar Medusa, sin middleware propio adicional | `admin/custom/route.ts` |
| GET | `/store/skin-shop` | Catálogo activo para invitado | Store público | `store/skin-shop/route.ts` |
| POST | `/store/early-access` | Registra al cliente. 201 al crear y 200 si ya existe | Cliente | `store/early-access/route.ts` |
| POST | `/store/analytics/events` | Valida, limita y deduplica eventos | Store público | `store/analytics/events/route.ts` |
| GET | `/admin/analytics` | Agrega actividad por periodo | Admin | `admin/analytics/route.ts` |
| GET | `/admin/early-access` | Lista prerregistros paginados | Admin | `admin/early-access/route.ts` |
| GET | `/store/game/characters` | Lista personajes con propiedad y equipamiento | Cliente | `store/game/characters/route.ts` |
| POST | `/store/game/characters/claim` | Concede personaje activo por código como recompensa | Cliente | `store/game/characters/claim/route.ts` |
| POST | `/store/game/characters/equip` | Equipa un personaje activo que posee el cliente | Cliente | `store/game/characters/equip/route.ts` |
| GET | `/store/game/profile` | Consulta estadísticas e inventario | Cliente | `store/game/profile/route.ts` |
| POST | `/store/game/runs` | Registra partida idempotente para el cliente | Cliente | `store/game/runs/route.ts` |
| GET | `/admin/game-tests` | Consulta entorno y permiso de escritura | Admin Game | `admin/game-tests/route.ts` |
| GET | `/admin/game-tests/:customer_id` | Lee perfil y catálogo de un cliente | Admin Game | `admin/game-tests/[customer_id]/route.ts` |
| POST | `/admin/game-tests/:customer_id/unlock` | Concede personaje de prueba | Admin Game | `admin/game-tests/[customer_id]/unlock/route.ts` |
| POST | `/admin/game-tests/:customer_id/runs` | Registra partida de prueba | Admin Game | `admin/game-tests/[customer_id]/runs/route.ts` |
| GET | `/api/payment-return` | Contrasta el retorno con la sesión de pago del carrito e intenta completar el pedido | Valida parámetros contra la sesión de pago y envía contexto del cliente disponible | `SF/src/app/api/payment-return/route.ts` |

Los siguientes endpoints se verifican por su consumo desde el proyecto. Sus handlers base proceden de la dependencia Medusa 2.21.2.

| Método | Ruta o familia | Función y requisito de acceso | Evidencia de consumo |
|---|---|---|---|
| POST | `/auth/customer/emailpass/register`, `/auth/customer/emailpass` | Alta de identidad y login con correo y contraseña | `docs/unity-examples/Scripts/Auth/GameAuth.cs`, `SF/src/lib/data/customer.ts` |
| POST | `/store/customers` | Crea cliente con token de registro | Mismos archivos |
| GET, POST | `/store/customers/me` | Lee o actualiza el cliente autenticado | `SF/src/lib/data/{customer,password}.ts` |
| GET | `/store/products`, `/store/product-variants/:id`, `/store/product-categories[/:id]`, `/store/collections[/:id]`, `/store/regions[/:id]`, `/store/locales` | Catálogo, regiones y localización. Store con clave publicable | `SF/src/lib/data/{products,variants,categories,collections,regions,locales}.ts` |
| POST | `/store/search` | Consulta índice de producto acotado a publicado y canales de la clave | `SF/src/lib/search-client.ts`, `BE/src/api/middlewares.ts`, `BE/src/search/product.ts` |
| GET | `/store/carts/:id`, `/store/shipping-options`, `/store/payment-providers` | Carrito, métodos de envío y medios de pago con el contexto disponible | `SF/src/lib/data/{cart,fulfillment,payment}.ts` |
| POST, DELETE | Operaciones de carrito, líneas, envío y pago mediante SDK | Crea, actualiza, completa el carrito, inicia pago y modifica líneas. Usa carrito y contexto de cliente disponible | `SF/src/lib/data/cart.ts` |
| GET | `/store/orders[/:id]` | Historial y detalle, con cabeceras de sesión disponibles | `SF/src/lib/data/orders.ts` |
| GET | `/health` | Salud del proceso, documentada para despliegue | `DEPLOYMENT.md` |

`SF/src/lib/data/{game,skin-shop-actions,early-access}.ts` conecta las vistas y acciones con Medusa. Los ejemplos Unity usan JSON y Bearer. Los endpoints Game identifican al jugador a partir de `req.auth_context.actor_id`. El validador de partidas exige UUID, código, bajas entre 0 y 1 000 000, duración entre 0 y 86 400 segundos y admite monedas opcionales como entero no negativo. Equipar y reclamar aceptan un código de hasta 100 caracteres. Evidencia en `BE/src/api/store/game/validators.ts`.

## 9. Base de datos y storage

`BE/medusa-config.ts` configura PostgreSQL mediante `DATABASE_URL`. `DEPLOYMENT.md` describe una base PostgreSQL de Railway para la demo. `GAME_DEPLOYMENT_CHECKLIST.md` recoge una auditoría de solo lectura del 18 de noviembre de 2026 en una conexión Supabase. En ese momento reportó las migraciones Analytics registradas y las cuatro tablas Game ausentes. El entorno efectivo actual está **NO VERIFICADO**.

| Tabla | Modelo bajo `BE/src/modules/` | Migración y restricciones |
|---|---|---|
| `game_character` | `game/models/game-character.ts` | `Migration20261112200320`. Código y variante únicos, variante opcional, un predeterminado activo en términos de borrado lógico |
| `player_character` | `game/models/player-character.ts` | Misma migración. FK a personaje y unicidad cliente/personaje. Fuente `default`, `purchase` o `reward`; pedido opcional |
| `game_player_profile` | `game/models/game-player-profile.ts` | Misma migración. Cliente único, FK opcional a personaje equipado |
| `game_run` | `game/models/game-run.ts` | Misma migración más `Migration20261202000000`. FK a personaje, par cliente/partida único, métricas no negativas y monedas opcionales |
| `analytics_event` | `analytics/models/analytics-event.ts` | `Migration20261027020839`. Identificador de evento único, ruta, nombre, visitante y sesión |
| `early_access_registration` | `analytics/models/early-access-registration.ts` | `Migration20261105234426`. Cliente único, correo y nombres opcionales |

Las migraciones residen en la carpeta `migrations/` de cada módulo. `game/migrations/Migration20261119000000.ts` añade RLS y revocación de permisos para roles de Data API. Las asociaciones a cliente, pedido y variante son lógicas en las migraciones propias. El diagrama marca FK en los enlaces físicos hacia el personaje.

```mermaid
erDiagram
    CUSTOMER ||..o| GAME_PLAYER_PROFILE : "cliente lógico"
    CUSTOMER ||..o{ PLAYER_CHARACTER : "cliente lógico"
    CUSTOMER ||..o{ GAME_RUN : "cliente lógico"
    CUSTOMER ||..o| EARLY_ACCESS_REGISTRATION : "cliente lógico"
    GAME_CHARACTER o|..o{ GAME_PLAYER_PROFILE : "FK equipado"
    GAME_CHARACTER ||..o{ PLAYER_CHARACTER : "FK inventario"
    GAME_CHARACTER ||..o{ GAME_RUN : "FK personaje"
    PRODUCT_VARIANT o|..o| GAME_CHARACTER : "variante lógica"
    COMMERCE_ORDER o|..o{ PLAYER_CHARACTER : "pedido lógico"
    GAME_CHARACTER {
        text id PK
        text code UK
        text product_variant_id
        boolean is_default
    }
    PLAYER_CHARACTER {
        text id PK
        text customer_id
        text character_id FK
        text unlock_source
        text order_id
    }
    GAME_PLAYER_PROFILE {
        text id PK
        text customer_id UK
        text equipped_character_id FK
    }
    GAME_RUN {
        text id PK
        text customer_id
        text run_id
        text character_id FK
        int zombies_killed
        int coins_collected
        int duration_seconds
    }
    EARLY_ACCESS_REGISTRATION {
        text id PK
        text customer_id UK
        text email
    }
    ANALYTICS_EVENT {
        text id PK
        text event_id UK
        text event_name
        text path
        text visitor_id
        text session_id
    }
```

**Consultas de aplicación.** Game filtra partidas e inventario por cliente con `listGameRuns` y `listPlayerCharacters`, luego suma las métricas en aplicación. El workflow de compra usa `query.graph` para resolver pago, colección, pedido y artículos, y busca personajes por variante. Analytics pagina eventos por fecha y cuenta prerregistros. El handler de prerregistro consulta el cliente autenticado antes de guardar sus datos. Evidencia en `BE/src/modules/{game,analytics}/service.ts`, `BE/src/workflows/unlock-purchased-characters.ts` y `BE/src/api/store/early-access/route.ts`.

**Almacenamiento.** `SF/public/{images,pwa}/` contiene los recursos versionados. `SF/next.config.js` define imágenes sin optimización y admite orígenes S3 y un patrón opcional de Medusa Cloud. `BE/medusa-config.ts` carece de proveedor personalizado de Supabase Storage. El antecedente de Supabase se refiere a PostgreSQL. Las seis tablas propias, las tablas de comercio, el registro efectivo de migraciones, los permisos y el proveedor de archivos de productos requieren inspección del entorno.

## 10. Pruebas

`BE/jest.config.js` selecciona suites por `TEST_TYPE`, y `BE/package.json` ofrece los scripts unitarios y de integración. La suite versionada está en `BE/src/modules/analytics/__tests__/analytics.unit.spec.ts`. Se localizaron archivos de preparación de integración, sin casos HTTP versionados en `BE/integration-tests/http/`. Game contiene cuatro verificadores bajo `BE/src/modules/game/scripts/`. El manifiesto de SF declara lint y verificación de tipos, sin suite automatizada propia.

| ID | Módulo / entorno | Escenario | Resultado esperado | Resultado observado | Estado |
|---|---|---|---|---|---|
| T01 | Analytics / local | Cuatro casos Jest de eventos, CTA, rutas y campos extra | Acepta eventos admitidos y rechaza entradas fuera del esquema | Aserciones localizadas. Sin corrida | NO VERIFICADO |
| T02 | Game / PostgreSQL local | `verify-phase15.ts` prueba FK, restricciones, inventario y personaje inicial | Unicidad, propiedad y perfil consistentes | Script localizado y base histórica documentada | NO VERIFICADO para esta revisión |
| T03 | API Game / HTTP local | `verify-phase2.ts` prueba autenticación, equipamiento, perfil y partidas | Aísla clientes y deduplica partidas | Aserciones localizadas. Sin corrida | NO VERIFICADO |
| T04 | Comercio y Game / local | `verify-phase3.ts` y checklist de despliegue | Un pedido elegible concede la variante una sola vez | El checklist registra verificación previa con PostgreSQL local y proveedor interno. Sin nueva corroboración | NO VERIFICADO para esta revisión |
| T05 | Admin Game / local | `verify-admin-game-tests.ts` prueba permisos, escritura, concesión y simulación | Bloqueo de actores no autorizados y consistencia de datos | Script localizado. Sin corrida | NO VERIFICADO |
| T06 | Web / local | Cuenta, prerregistro repetido, carrito y demo de checkout | Sesión, registro único y pedido visible | Código y guía en `DEPLOYMENT.md`. Sin navegación de prueba | NO VERIFICADO |
| T07 | PWA / local y HTTPS | Worker, caché, recarga offline e instalación | HTML público guardado, contingencia e instalación según plataforma | Código y recursos inspeccionados. Sin navegador | NO VERIFICADO |
| T08 | Railway / producción | Salud, catálogo, login, Redis, Analytics y migraciones | Servicios conectados, tablas presentes y procesamiento de eventos | Configuración y antecedente documental únicamente | NO VERIFICADO |
| T09 | Pago / sandbox de despliegue | Compra, captura, desbloqueo y aislamiento | Skin concedida solo al comprador de variante elegible | Prueba externa pendiente en checklist Game | PENDIENTE |
| T10 | Unity / dispositivo | Login, sincronización web, equipamiento y repetición de partida | Inventario compartido y una sola partida registrada | Ejemplos C# inspeccionados. Sin ejecución | NO VERIFICADO |

Para registrar resultados nuevos, anotar revisión, entorno, fecha, datos ficticios, pasos, observación y evidencia. Los verificadores que escriben datos requieren una base aislada. Esta auditoría no ejecutó suites ni acciones contra servicios.

## 11. Métricas y monitoreo

| Evento o métrica | Origen |
|---|---|
| `page_view` | Tracker al observar la ruta |
| `hero_enter_shelter_click`, `side_menu_store_click`, `nav_home_click` | Controles de navegación etiquetados |
| `early_access_cta_click` | Acción o enlace de prerregistro |
| `product_add_to_cart_success` | Adición de producto completada |
| `early_access_registered` | Conteo de registros en el periodo calculado por el backend |
| Totales | Eventos por nombre, total general que incluye prerregistros y vistas por ruta |

El tracker conserva visitante en `localStorage` y sesión en `sessionStorage`; envía con `keepalive`. El esquema valida UUID y ruta local de hasta 2 048 caracteres sin query ni fragmento, y rechaza campos adicionales. El endpoint limita a 60 eventos por sesión en 60 segundos, admite hasta 10 000 sesiones activas en un mapa en memoria por proceso y devuelve 429 cuando aplica el límite. La persistencia deduplica por `event_id`. Evidencia en `SF/src/modules/analytics/components/analytics-tracker.tsx`, `BE/src/api/store/analytics/events/route.ts`, `BE/src/modules/analytics/{types,service}.ts`.

Los paneles de `BE/src/admin/routes/{analytics,early-access,game-tests}/` permiten revisar agregados, prerregistros y estadísticas de pruebas. Hay logs del proceso backend y mensajes de operaciones Game. `SF/next.config.js` desactiva URLs completas en el logging de fetch. `BE/instrumentation.ts` contiene una plantilla comentada de OpenTelemetry. Quedan pendientes datos de ejecución, captura de paneles y logs, series de disponibilidad y latencia, y evidencia de alertas o exportación de trazas.

## 12. Despliegue

`DEPLOYMENT.md` describe dos servicios Railway desde la raíz que contiene el lockfile, con PostgreSQL y Redis. `{BE,SF}/railway.json` declara build, start y reinicio por fallo con hasta diez reintentos. La configuración efectiva de la plataforma, incluidos dominios y Pre-deploy, queda por confirmar.

| Etapa | Backend | Storefront |
|---|---|---|
| Instalación | `npm ci --include=dev` desde raíz | Igual |
| Build | `npm run build --workspace=@dtc/backend` ejecuta `medusa build` | `npm run build --workspace=@dtc/storefront` ejecuta el wrapper Next |
| Pre-deploy documentado | `npm run migrate --workspace=@dtc/backend` ejecuta `medusa db:migrate` | Sin migraciones declaradas |
| Start | `npm run start --workspace=@dtc/backend`. Valida entorno y arranca el servidor generado en `.medusa/server`; usa `PORT` o 9000 | `npm run start --workspace=@dtc/storefront`. Valida entorno y arranca en `0.0.0.0` |
| Verificaciones de la guía | `/health`, `/app`, Store API | `/opengraph-image.jpg` para proceso y portada regional para integración |

Fuentes: `{BE,SF}/package.json`, `BE/scripts/{start,validate-production-env}.js`, `SF/scripts/run-next.js`, `SF/check-production-env.js`, `DEPLOYMENT.md` y `GAME_DEPLOYMENT_CHECKLIST.md`. La guía de demo contempla seed inicial y productos de muestra. Game usa `BE/src/scripts/seed-game-character.ts`. La lista histórica de migraciones Game incluye las dos iniciales. El árbol revisado agrega `Migration20261202000000` para monedas. En producción se configuran módulos Redis para eventos, workflows, caché y bloqueos. Se necesita comprobar el consumidor efectivo.

| Grupo | Variables identificadas por nombre |
|---|---|
| Backend | `NODE_ENV`, `PORT`, `DATABASE_URL`, `REDIS_URL`, `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS`, `JWT_SECRET`, `COOKIE_SECRET`. La plantilla incluye `DB_NAME` |
| Game y Railway | `GAME_TEST_ADMIN_IDS`, `GAME_TEST_WRITES_ENABLED`, `GAME_TEST_DEPLOYED_WRITES_ENABLED`, `RAILWAY_ENVIRONMENT_ID`, `RAILWAY_ENVIRONMENT_NAME`. El checklist menciona `MEDUSA_WORKER_MODE` |
| Storefront | `NODE_ENV`, `PORT`, `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, `NEXT_PUBLIC_DEFAULT_REGION` |
| Servicios opcionales | `NEXT_PUBLIC_STRIPE_KEY`, `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`, `NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID`, `MEDUSA_CLOUD_S3_HOSTNAME`, `MEDUSA_CLOUD_S3_PATHNAME` |

Evidencia en plantillas `{BE,SF}/.env.template`, validadores de arranque, `BE/src/lib/game-test-access.ts`, `SF/src/modules/checkout/components/payment-wrapper/index.tsx` y `SF/next.config.js`. La tienda incorpora variables públicas durante la compilación. La demo documenta pago manual `pp_system_default`; Stripe está previsto por la UI y necesita proveedor backend y pruebas sandbox. Supabase figura como destino PostgreSQL en un antecedente, mientras que la guía de demo describe PostgreSQL de Railway.

**Repositorio.** `origin` apunta a [Gaelmalacara/webProgresiva](https://github.com/Gaelmalacara/webProgresiva). Visibilidad, acceso y correspondencia con el despliegue **NO VERIFICADOS**. Los archivos Railway y la guía revisada no identifican dominios públicos concretos para las aplicaciones.

## 13. Integración con el videojuego

| Capacidad | Evidencia y comportamiento | Estado |
|---|---|---|
| Catálogo | `BE/src/modules/game/models/game-character.ts` define código, habilidad, actividad, predeterminado y variante | IMPLEMENTADO. Verificar asociación con personajes del cliente Unity |
| Inventario inicial | `assignDefaultCharacter` en `BE/src/modules/game/service.ts` crea propiedad y equipamiento inicial según perfil. Seed de ejemplo en `BE/src/scripts/seed-game-character.ts` | IMPLEMENTADO. Validar con cuenta nueva |
| Recompensa | `claimShopCharacter` concede el personaje activo con fuente `reward`; la web lo invoca desde `SF/src/lib/data/skin-shop-actions.ts` | IMPLEMENTADO. El servicio acepta personajes activos aunque tengan variante comercial. Validar la regla comercial de reclamo |
| Equipamiento | El servicio Game valida propiedad y personaje activo antes de actualizar el perfil | IMPLEMENTADO. Verificar reflejo en Unity |
| Perfil | El servicio Game agrega partidas, bajas, récord de bajas, mejor registro de monedas, tiempo total, equipado e inventario | IMPLEMENTADO. Verificar coincidencia entre backend, web y Unity |
| Partidas | `BE/src/api/store/game/runs/route.ts` y servicio Game validan entradas y aplican idempotencia por cliente y UUID | IMPLEMENTADO. Probar reenvío y sincronización tras una partida real |
| Compra | `BE/src/subscribers/unlock-purchased-characters.ts` procesa captura y pedido colocado. El workflow homónimo exige pedido elegible y captura neta suficiente y enlaza variantes con propiedad `purchase` | PARCIAL. Falta observar checkout sandbox, Redis y actualización del cliente |
| Unity y Android | `docs/unity-examples/Scripts/` incluye auth, API, contratos, sesión y demo; `docs/android-examples/` contiene ejemplos Kotlin | PARCIAL. Falta ejecutar un proyecto completo y probar en dispositivo |

`GAME_DEPLOYMENT_CHECKLIST.md` documenta que la captura neta considera reembolsos ya registrados y deja fuera la revocación automática posterior y la reconciliación de eventos perdidos. Las métricas de partida proceden del cliente con validación de propiedades y rangos. No se localizó evidencia de validación del resultado de la partida por un servidor de juego.

## 14. Evidencias pendientes

- [ ] Capturar portada, galería, equipo, skins de invitado y de cliente, login, alta, prerregistro, perfil, pedidos, carrito y checkout en escritorio y móvil.
- [ ] Contrastar el mapa Mermaid con enlaces y redirecciones efectivas, y exportarlo como figura.
- [ ] Recuperar wireframes y mockups del equipo si existen. Identificar fecha y versión de los artefactos.
- [ ] Capturar Service Workers, control de página, Cache Storage y entradas.
- [ ] Capturar recarga offline de páginas preparadas, transición interna, ruta sin preparar y recuperación de red.
- [ ] Capturar panel Manifest, iconos, diálogos e instalaciones en escritorio, Android e iOS según disponibilidad.
- [ ] Confirmar proveedor, esquema, seis tablas propias, tablas de comercio, migraciones e índices. Documentar RLS y permisos si aplica Supabase.
- [ ] Verificar proveedor de imágenes de producto, almacenamiento local y, si existe, bucket con permisos y configuración.
- [ ] Ejecutar pruebas unitarias, verificadores Game en base aislada, pruebas de storefront y validación de accesibilidad y rendimiento.
- [ ] Ejecutar en Unity login, catálogo, inventario, equipamiento y envío de una partida con repetición. Comparar con la cuenta web.
- [ ] Verificar compra sandbox, captura, consumidor Redis, concesión única y aislamiento de otros clientes.
- [ ] Capturar métricas, paneles de Admin y logs con datos ficticios u ocultando información sensible.
- [ ] Confirmar URL pública de ambas apps, HTTPS, salud, revisión desplegada, rama y acceso al repositorio GitHub.

