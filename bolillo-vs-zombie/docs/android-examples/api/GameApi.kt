package com.example.bolillovszombie.api

import com.example.bolillovszombie.model.*
import java.io.IOException
import java.net.URI
import java.net.HttpURLConnection
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject

class HttpFailure(val status: Int, val path: String, val retryAfter: String?) :
    IOException("HTTP $status en $path")

class InvalidResponse(val path: String) : IOException("Respuesta inesperada en $path")

class GameApi(origin: String, private val key: String) {
    private val base = origin.trim().trimEnd('/').also {
        val uri = URI(it)
        require(uri.scheme.equals("https", ignoreCase = true) && uri.host != null &&
            uri.rawPath.isEmpty() && uri.userInfo == null &&
            uri.rawQuery == null && uri.rawFragment == null) {
            "Configura un origen HTTPS válido sin rutas ni credenciales."
        }
    }

    private data class Response(val status: Int, val body: String)

    private suspend fun request(
        path: String,
        expected: Set<Int> = setOf(200),
        body: String? = null,
        store: Boolean = false,
        token: String? = null
    ): Response = withContext(Dispatchers.IO) {
        val conn = URI(base + path).toURL().openConnection() as HttpURLConnection
        try {
            conn.requestMethod = if (body == null) "GET" else "POST"
            conn.connectTimeout = 10_000
            conn.readTimeout = 15_000
            conn.instanceFollowRedirects = false
            conn.useCaches = false
            conn.setRequestProperty("Accept", "application/json")
            if (store) {
                require(key.isNotBlank()) { "Configura la clave publicable." }
                conn.setRequestProperty("x-publishable-api-key", key.trim())
            }
            token?.let { conn.setRequestProperty("Authorization", "Bearer $it") }
            if (body != null) {
                val bytes = body.toByteArray(Charsets.UTF_8)
                conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json")
                conn.setFixedLengthStreamingMode(bytes.size)
                conn.outputStream.use { it.write(bytes) }
            }
            val status = conn.responseCode
            if (status !in expected) throw HttpFailure(status, path, conn.getHeaderField("Retry-After"))
            Response(status, conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() })
        } finally {
            conn.disconnect()
        }
    }

    private fun <T> parse(path: String, response: Response, decode: (JSONObject) -> T): T {
        try {
            return decode(JSONObject(response.body))
        } catch (_: JSONException) {
            throw InvalidResponse(path)
        }
    }

    suspend fun health(): Int = request("/health").status

    suspend fun login(email: String, password: String): String =
        authToken("/auth/customer/emailpass", email, password)

    suspend fun register(email: String, password: String): String {
        val registration = authToken("/auth/customer/emailpass/register", email, password)
        val path = "/store/customers"
        val response = request(path, body = JSONObject().put("email", email).toString(),
            store = true, token = registration)
        if (parse(path, response) { it.getJSONObject("customer").getString("id") }.isBlank()) {
            throw InvalidResponse(path)
        }
        return login(email, password)
    }

    private suspend fun authToken(path: String, email: String, password: String): String {
        val body = JSONObject().put("email", email).put("password", password).toString()
        return parse(path, request(path, body = body)) { it.getString("token") }
            .takeIf { it.isNotBlank() } ?: throw InvalidResponse(path)
    }

    suspend fun characters(token: String): List<GameCharacter> {
        val path = "/store/game/characters"
        return parse(path, request(path, store = true, token = token)) { json ->
            val array = json.getJSONArray("characters")
            List(array.length()) { GameCharacter.fromJson(array.getJSONObject(it)) }
        }
    }

    suspend fun profile(token: String): GameProfile {
        val path = "/store/game/profile"
        return parse(path, request(path, store = true, token = token)) { GameProfile.fromJson(it) }
    }

    suspend fun equip(token: String, code: String): String {
        val path = "/store/game/characters/equip"
        val body = JSONObject().put("character_code", code).toString()
        return parse(path, request(path, body = body, store = true, token = token)) {
            it.getString("equipped_character")
        }.takeIf { it == code.trim() } ?: throw InvalidResponse(path)
    }

    suspend fun submit(token: String, pending: PendingRun): RunReceipt {
        val path = "/store/game/runs"
        val response = request(path, expected = setOf(200, 201), body = pending.body,
            store = true, token = token)
        val receipt = parse(path, response) {
            RunReceipt(response.status, it.getBoolean("created"), GameRun.fromJson(it.getJSONObject("run")))
        }
        if (receipt.run.id != pending.id || receipt.created != (receipt.status == 201)) {
            throw InvalidResponse(path)
        }
        return receipt
    }
}
