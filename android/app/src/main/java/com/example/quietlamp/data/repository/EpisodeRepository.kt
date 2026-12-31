package com.example.quietlamp.data.repository

import android.net.Uri
import com.example.quietlamp.data.local.DownloadFileStore
import com.example.quietlamp.data.local.EpisodeCacheStore
import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.remote.EpisodeApiClient
import com.example.quietlamp.data.remote.EpisodeJsonParser
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext

sealed interface PlayableSource {
    data class LocalFile(val uri: Uri) : PlayableSource
    data class RemoteStream(val uri: Uri) : PlayableSource
}

class EpisodeRepository(
    private val apiClient: EpisodeApiClient,
    private val cacheStore: EpisodeCacheStore,
    private val downloadStore: DownloadFileStore,
) {
    val downloadedIdsByLang: StateFlow<Map<String, Set<String>>> = downloadStore.downloadedIdsByLang

    suspend fun getCachedEpisodes(lang: String): List<Episode> = withContext(Dispatchers.IO) {
        downloadStore.refreshForLanguage(lang)
        val raw = cacheStore.readRawJson(lang) ?: return@withContext emptyList()
        runCatching { EpisodeJsonParser.parse(raw) }.getOrDefault(emptyList())
    }

    suspend fun fetchAndCacheEpisodes(lang: String): Result<List<Episode>> = withContext(Dispatchers.IO) {
        runCatching {
            val raw = apiClient.fetchEpisodesRawJson(lang)
            val parsed = EpisodeJsonParser.parse(raw)
            cacheStore.writeRawJson(lang, raw)
            downloadStore.refreshForLanguage(lang)
            parsed
        }
    }

    suspend fun findEpisode(lang: String, episodeId: String): Episode? {
        val cached = getCachedEpisodes(lang).firstOrNull { it.id == episodeId }
        if (cached != null) return cached
        return fetchAndCacheEpisodes(lang).getOrNull()?.firstOrNull { it.id == episodeId }
    }

    fun resolvePlayableSource(lang: String, episode: Episode): PlayableSource {
        val localFile = downloadStore.getDownloadedFile(lang, episode)
        return if (localFile != null) {
            PlayableSource.LocalFile(Uri.fromFile(localFile))
        } else {
            PlayableSource.RemoteStream(Uri.parse(apiClient.buildAudioUrl(episode.audioPath)))
        }
    }

    fun isDownloaded(lang: String, episode: Episode): Boolean =
        downloadStore.getDownloadedFile(lang, episode) != null

    fun deleteDownload(lang: String, episode: Episode) {
        downloadStore.deleteEpisode(lang, episode)
    }

    fun buildAudioUrl(audioPath: String): String = apiClient.buildAudioUrl(audioPath)
}
