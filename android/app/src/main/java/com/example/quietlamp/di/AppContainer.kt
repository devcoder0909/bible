package com.example.quietlamp.di

import android.content.Context
import com.example.quietlamp.BuildConfig
import com.example.quietlamp.data.local.DownloadFileStore
import com.example.quietlamp.data.local.EpisodeCacheStore
import com.example.quietlamp.data.local.LanguageCatalog
import com.example.quietlamp.data.local.SettingsStore
import com.example.quietlamp.data.remote.EpisodeApiClient
import com.example.quietlamp.data.repository.EpisodeRepository
import com.example.quietlamp.player.PlaybackControllerManager
import com.example.quietlamp.player.SleepTimerCoordinator
import com.example.quietlamp.worker.EpisodeDownloadManager

class AppContainer(appContext: Context) {
    val languageCatalog = LanguageCatalog(appContext)
    val settingsStore = SettingsStore(appContext)
    val cacheStore = EpisodeCacheStore(appContext)
    val downloadStore = DownloadFileStore(appContext)
    val apiClient = EpisodeApiClient(BuildConfig.API_BASE_URL)
    val episodeRepository = EpisodeRepository(
        apiClient = apiClient,
        cacheStore = cacheStore,
        downloadStore = downloadStore,
    )
    val downloadManager = EpisodeDownloadManager(appContext)
    val sleepTimerCoordinator = SleepTimerCoordinator()
    val playbackControllerManager = PlaybackControllerManager(appContext)
}
