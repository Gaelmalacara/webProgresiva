# Bolillo vs Zombie · Android inicio rápido

La primera prueba es `GET /health` desde una app Kotlin. Solo necesita la URL HTTPS del backend. Para consultar personajes necesitarás también la clave publicable y una cuenta de cliente de pruebas.

1. En Android Studio crea **New Project → Empty Views Activity**, Kotlin, paquete `com.example.bolillovszombie`. Conserva las versiones de SDK, Gradle y Kotlin de la plantilla e instala el SDK que te pida. [Proyecto y SDK](GUIA_COMPLETA_ANDROID_BACKEND.md#1-crear-el-proyecto-y-configurar-el-sdk).
2. En `app/src/main/AndroidManifest.xml`, antes de `<application>`, añade `<uses-permission android:name="android.permission.INTERNET" />`.
3. Conserva AppCompat. En `app/build.gradle.kts`, agrega `implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")` al bloque `dependencies` si el módulo carece de una dependencia Lifecycle compatible. Sincroniza Gradle. [Dependencias y archivos](GUIA_COMPLETA_ANDROID_BACKEND.md#dependencias).
4. Copia los cuatro archivos de [docs/android-examples](docs/android-examples) a `app/src/main/java/com/example/bolillovszombie/`, con sus subcarpetas. Reemplaza la Activity de la plantilla. En `ApiConfig.kt` sustituye `https://<DOMINIO_HTTPS_DEL_BACKEND_RAILWAY>` por el origen real, sin rutas. Completa `PUBLISHABLE_KEY` si vas a probar Game. [Origen y encabezados](GUIA_COMPLETA_ANDROID_BACKEND.md#2-origen-https-encabezados-y-transporte).
5. Selecciona un emulador o dispositivo físico, pulsa **Run** y toca **Comprobar /health**. Debe aparecer `HTTP 200 — conexión correcta`. [Ejecutar y abrir Logcat](GUIA_COMPLETA_ANDROID_BACKEND.md#9-ejecutar-en-emulador-o-dispositivo-físico).
6. Para probar Game, introduce la cuenta autorizada y pulsa **Iniciar sesión**. Si JWT y clave son válidos, se carga el catálogo. Después puedes equipar un personaje, consultar estadísticas o simular una partida en el entorno autorizado. [Registro y sesión](GUIA_COMPLETA_ANDROID_BACKEND.md#3-registro-login-y-sesión) · [Pruebas en Postman y Android](GUIA_COMPLETA_ANDROID_BACKEND.md#11-pruebas-con-postman-y-android).

Si no responde salud, verifica el origen HTTPS, la conectividad del dispositivo y el manifiesto. Si salud responde pero el catálogo devuelve `400`, revisa la clave. Un `401` requiere comprobar credenciales, entorno y Customer. [Diagnóstico](GUIA_COMPLETA_ANDROID_BACKEND.md#10-diagnóstico).
