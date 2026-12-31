package com.example.quietlamp.data.remote

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class EpisodeApiClient(private val baseUrl: String) {

    suspend fun fetchEpisodesRawJson(lang: String): String = withContext(Dispatchers.IO) {
        val encodedLang = URLEncoder.encode(lang.trim().lowercase(), Charsets.UTF_8.name())
        val endpoint = "${baseUrl.trimEnd('/')}/v1/episodes?lang=$encodedLang"
        val connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 10_000
            readTimeout = 15_000
            setRequestProperty("Accept", "application/json")
        }

        try {
            val status = connection.responseCode
            if (status !in 200..299) {
                throw IOException("HTTP $status while fetching episodes")
            }
            val body = connection.inputStream.bufferedReader(Charsets.UTF_8).use { reader ->
                val text = reader.readText()
                if (text.length > MAX_JSON_CHARS) {
                    throw IOException("Episode catalog exceeds maximum supported size")
                }
                text
            }
            body
        } finally {
            connection.disconnect()
        }
    }

    fun buildAudioUrl(audioPath: String): String {
        val cleanPath = if (audioPath.startsWith("/")) audioPath else "/$audioPath"
        return "${baseUrl.trimEnd('/')}$cleanPath"
    }

    private companion object {
        const val MAX_JSON_CHARS = 2 * 1024 * 1024
    }
}
