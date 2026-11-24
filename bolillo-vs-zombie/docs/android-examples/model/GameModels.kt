package com.example.bolillovszombie.model

import java.util.UUID
import org.json.JSONObject

data class GameCharacter(
    val code: String,
    val name: String,
    val description: String?,
    val abilityName: String,
    val abilityDescription: String,
    val unlocked: Boolean,
    val equipped: Boolean
) {
    companion object {
        fun fromJson(json: JSONObject) = GameCharacter(
            json.getString("code"), json.getString("name"),
            if (json.isNull("description")) null else json.getString("description"),
            json.getString("ability_name"), json.getString("ability_description"),
            json.getBoolean("unlocked"), json.getBoolean("equipped")
        )
    }
}

data class GameProfile(
    val totalRuns: Long,
    val totalKills: Long,
    val bestRun: Int,
    val totalSeconds: Long,
    val equipped: String?,
    val owned: List<String>
) {
    companion object {
        fun fromJson(json: JSONObject): GameProfile {
            val owned = json.getJSONArray("owned_characters")
            return GameProfile(
                json.getLong("total_runs"), json.getLong("total_zombies_killed"),
                json.getInt("best_run"), json.getLong("total_playtime_seconds"),
                if (json.isNull("equipped_character")) null else json.getString("equipped_character"),
                List(owned.length()) { owned.getString(it) }
            )
        }
    }
}

data class GameRun(val id: String, val characterCode: String, val kills: Int, val seconds: Int) {
    companion object {
        fun fromJson(json: JSONObject) = GameRun(
            json.getString("run_id"), json.getString("character_code"),
            json.getInt("zombies_killed"), json.getInt("duration_seconds")
        )
    }
}

data class RunReceipt(val status: Int, val created: Boolean, val run: GameRun)

class PendingRun private constructor(val id: String, val body: String) {
    companion object {
        fun newId(): String = UUID.randomUUID().toString()

        fun finish(id: String, code: String, kills: Int, seconds: Int): PendingRun {
            require(code.trim().length in 1..100 && kills in 0..1_000_000 && seconds in 0..86_400)
            val body = JSONObject()
                .put("run_id", id)
                .put("character_code", code.trim())
                .put("zombies_killed", kills)
                .put("duration_seconds", seconds)
                .toString()
            return PendingRun(id, body)
        }
    }
}
