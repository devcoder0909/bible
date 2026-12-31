package com.example.quietlamp.data.remote

import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.model.Mood
import org.json.JSONArray

object EpisodeJsonParser {

    private val SAFE_ID_REGEX = Regex("^[a-zA-Z0-9_-]{1,80}$")
    private val SAFE_AUDIO_PATH_REGEX =
        Regex("^/v1/audio/[a-z]{2,3}(?:-[a-z]{2,4})?/[a-z0-9][a-z0-9._-]{0,119}\\.(mp3|m4a|aac|ogg|opus|wav)$")

    fun parse(rawJson: String): List<Episode> {
        val array = JSONArray(rawJson)
        val result = ArrayList<Episode>(array.length())

        for (i in 0 until array.length()) {
            val obj = array.optJSONObject(i) ?: continue
            val id = obj.optString("id", "").trim()
            val title = obj.optString("title", "").trim()
            val moodRaw = obj.optString("mood", "").trim()
            val durationSec = obj.optInt("durationSec", -1)
            val audioPath = obj.optString("audioPath", "").trim()
            val version = obj.optInt("version", 0)

            val mood = Mood.fromKey(moodRaw) ?: continue
            if (!SAFE_ID_REGEX.matches(id)) continue
            if (title.isEmpty()) continue
            if (durationSec < 0) continue
            if (!SAFE_AUDIO_PATH_REGEX.matches(audioPath)) continue
            if (version < 1) continue

            result.add(
                Episode(
                    id = id,
                    title = title,
                    mood = mood,
                    durationSec = durationSec,
                    audioPath = audioPath,
                    version = version,
                ),
            )
        }
        return result
    }
}
