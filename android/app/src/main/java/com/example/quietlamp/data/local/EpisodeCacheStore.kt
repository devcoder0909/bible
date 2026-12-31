package com.example.quietlamp.data.local

import android.content.Context
import java.io.File

class EpisodeCacheStore(private val context: Context) {

    private val cacheDir: File
        get() = File(context.filesDir, "episode_cache").apply { mkdirs() }

    private fun safeLang(lang: String): String {
        val cleaned = lang.trim().lowercase()
        require(LANG_REGEX.matches(cleaned)) { "Invalid language code" }
        return cleaned
    }

    fun readRawJson(lang: String): String? {
        val file = File(cacheDir, "episodes_${safeLang(lang)}.json")
        if (!file.exists() || !file.isFile) return null
        return runCatching { file.readText(Charsets.UTF_8) }.getOrNull()
    }

    fun writeRawJson(lang: String, rawJson: String) {
        val code = safeLang(lang)
        val target = File(cacheDir, "episodes_${code}.json")
        val tmp = File(cacheDir, "episodes_${code}.json.tmp")
        tmp.writeText(rawJson, Charsets.UTF_8)
        if (!tmp.renameTo(target)) {
            target.writeText(rawJson, Charsets.UTF_8)
            tmp.delete()
        }
    }

    private companion object {
        val LANG_REGEX = Regex("^[a-z]{2,3}(?:-[a-z]{2,4})?$")
    }
}
