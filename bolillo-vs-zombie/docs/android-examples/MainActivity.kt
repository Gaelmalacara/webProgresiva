package com.example.bolillovszombie

import android.os.Bundle
import android.text.InputType
import android.util.Log
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.lifecycleScope
import com.example.bolillovszombie.api.GameApi
import com.example.bolillovszombie.api.HttpFailure
import com.example.bolillovszombie.api.InvalidResponse
import com.example.bolillovszombie.model.GameCharacter
import com.example.bolillovszombie.model.GameProfile
import com.example.bolillovszombie.model.PendingRun
import java.io.IOException
import java.net.SocketTimeoutException
import javax.net.ssl.SSLException
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {
    private var api: GameApi? = null
    private lateinit var content: LinearLayout
    private val buttons = mutableListOf<Button>()
    private var token: String? = null
    private var account: String? = null
    private var catalog = emptyList<GameCharacter>()
    private var profile: GameProfile? = null
    private var equipped: String? = null
    private var pending: PendingRun? = null
    private var pendingAccount: String? = null
    private var status = "Comprueba la conexión."
    private var busy = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        api = runCatching { GameApi(ApiConfig.ORIGIN, ApiConfig.PUBLISHABLE_KEY) }.getOrNull()
        if (api == null) status = "Configura un origen HTTPS válido en ApiConfig.kt."
        val scroll = ScrollView(this).apply { isFillViewport = true }
        content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            val margin = (20 * resources.displayMetrics.density).toInt()
            setPadding(margin, margin, margin, margin)
        }
        scroll.addView(content)
        setContentView(scroll)
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        ViewCompat.requestApplyInsets(scroll)
        render()
    }

    private fun render() {
        content.removeAllViews()
        buttons.clear()
        label(status)
        val client = api ?: return
        button("Comprobar /health") { execute { status = "HTTP ${client.health()} — conexión correcta" } }
        val jwt = token
        if (jwt == null) {
            val email = input("Correo", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS)
            val password = input("Contraseña", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)
            button("Iniciar sesión") { authenticate(client, email, password, false) }
            button("Registrar cuenta de prueba") { authenticate(client, email, password, true) }
            return
        }

        button("Cerrar sesión") {
            clearSession()
            status = "Sesión cerrada."
            render()
        }
        button("Actualizar personajes") {
            execute {
                catalog = client.characters(jwt)
                equipped = catalog.firstOrNull { it.equipped }?.code
                status = "Catálogo actualizado."
            }
        }
        for (character in catalog) {
            val marker = when {
                !character.unlocked -> "Bloqueado"
                character.code == equipped -> "Equipado"
                else -> "Disponible"
            }
            label("${character.name} (${character.code}) — $marker")
            character.description?.let { label(it) }
            label("${character.abilityName}: ${character.abilityDescription}")
            if (character.unlocked) button("Equipar ${character.name}") {
                execute {
                    equipped = client.equip(jwt, character.code)
                    status = "Personaje equipado."
                }
            }
        }
        button("Consultar estadísticas") {
            execute {
                profile = client.profile(jwt).also { equipped = it.equipped }
                status = "Estadísticas actualizadas."
            }
        }
        profile?.let {
            label("Partidas: ${it.totalRuns} | Zombis: ${it.totalKills} | Mejor: ${it.bestRun}")
            label("Tiempo total: ${it.totalSeconds} s | Equipado: ${equipped ?: "ninguno"}")
            label("Inventario: ${it.owned.joinToString()}")
        }
        val code = equipped
        if (pending == null && code != null) {
            button("Simular partida de 50 zombis") {
                execute {
                    val id = PendingRun.newId()
                    pending = PendingRun.finish(id, code, kills = 50, seconds = 180)
                    pendingAccount = account
                    sendPending(client, jwt)
                }
            }
        } else if (pending != null && pendingAccount == account) {
            button("Reenviar la misma partida") { execute { sendPending(client, jwt) } }
        } else if (pending != null) {
            label("Para reenviar la partida pendiente, vuelve a la cuenta que la creó.")
        }
    }

    private fun authenticate(client: GameApi, email: EditText, field: EditText, register: Boolean) {
        val address = email.text.toString().trim()
        val password = field.text.toString()
        field.text.clear()
        execute {
            require(address.isNotBlank() && password.isNotEmpty()) { "Introduce correo y contraseña." }
            val jwt = if (register) client.register(address, password) else client.login(address, password)
            val characters = client.characters(jwt)
            token = jwt
            account = address
            catalog = characters
            equipped = characters.firstOrNull { it.equipped }?.code
            status = "Sesión iniciada. Catálogo recibido."
        }
    }

    private suspend fun sendPending(client: GameApi, jwt: String) {
        val run = checkNotNull(pending)
        check(pendingAccount == account)
        val receipt = client.submit(jwt, run)
        pending = null
        pendingAccount = null
        val confirmation = if (receipt.created) "Partida guardada (201)." else "Partida ya guardada (200)."
        status = confirmation
        try {
            profile = client.profile(jwt).also { equipped = it.equipped }
            status = "$confirmation Estadísticas actualizadas."
        } catch (error: IOException) {
            if (error is HttpFailure && error.status == 401) clearSession()
            logFailure(error)
            status = "$confirmation " + if (token == null) "Inicia sesión para consultar el perfil."
                else "Consulta las estadísticas otra vez."
        }
    }

    private fun clearSession() {
        token = null
        account = null
        catalog = emptyList()
        profile = null
        equipped = null
    }

    private fun execute(block: suspend () -> Unit) {
        if (busy) return
        busy = true
        buttons.forEach { it.isEnabled = false }
        lifecycleScope.launch {
            try {
                block()
            } catch (error: HttpFailure) {
                logFailure(error)
                status = when {
                    error.status == 401 && error.path == "/auth/customer/emailpass" ->
                        "Revisa el correo y la contraseña."
                    error.status == 401 && error.path.startsWith("/store/game/") -> {
                        clearSession()
                        "Inicia sesión con un Customer válido del mismo entorno."
                    }
                    error.status == 400 -> "Revisa los datos, el inventario y la clave publicable (HTTP 400)."
                    error.status == 404 -> "No se encontró la ruta o el personaje (HTTP 404)."
                    error.status == 429 -> "Demasiadas solicitudes. Espera antes de reintentar (HTTP 429)."
                    else -> "La solicitud no se completó (HTTP ${error.status})."
                }
            } catch (error: InvalidResponse) {
                logFailure(error)
                status = "El backend devolvió un formato inesperado."
            } catch (_: SocketTimeoutException) {
                status = "Tiempo de espera agotado. Si hay una partida pendiente, conserva su UUID."
            } catch (_: SSLException) {
                status = "No se pudo verificar la conexión HTTPS."
            } catch (error: IOException) {
                logFailure(error)
                status = "No hubo respuesta. Revisa la conexión y el origen."
            } catch (_: SecurityException) {
                status = "Verifica el permiso INTERNET en el manifiesto."
            } catch (error: IllegalArgumentException) {
                status = error.message ?: "Revisa la configuración."
            } finally {
                busy = false
                if (!isDestroyed && !isFinishing) render()
            }
        }
    }

    private fun logFailure(error: IOException) {
        val detail = when (error) {
            is HttpFailure, is InvalidResponse -> error.message
            else -> error.javaClass.simpleName
        }
        Log.w("BolilloApi", detail.orEmpty())
    }

    private fun label(value: String) {
        content.addView(TextView(this).apply { text = value })
    }

    private fun input(hint: String, type: Int): EditText =
        EditText(this).apply {
            this.hint = hint
            setSingleLine(true)
            inputType = type
            isSaveEnabled = false
            content.addView(this)
        }

    private fun button(title: String, onClick: () -> Unit) {
        val view = Button(this).apply {
            text = title
            setOnClickListener { onClick() }
        }
        buttons.add(view)
        content.addView(view)
    }
}
