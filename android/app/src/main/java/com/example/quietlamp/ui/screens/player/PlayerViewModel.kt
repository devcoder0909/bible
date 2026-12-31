package com.example.quietlamp.ui.screens.player

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.quietlamp.data.local.SettingsStore
import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.repository.EpisodeRepository
import com.example.quietlamp.data.repository.PlayableSource
import com.example.quietlamp.player.PlaybackControllerManager
import com.example.quietlamp.player.PlaybackSnapshot
import com.example.quietlamp.player.SleepTimerCoordinator
import com.example.quietlamp.player.SleepTimerState
import com.example.quietlamp.worker.DownloadStatus
import com.example.quietlamp.worker.EpisodeDownloadManager
import com.example.quietlamp.worker.EpisodeDownloadState
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class PlayerUiState(
    val activeLang: String? = null,
    val episode: Episode? = null,
    val isLoadingEpisode: Boolean = true,
    val isOfflineSource: Boolean = false,
    val playback: PlaybackSnapshot = PlaybackSnapshot(),
    val sleepTimer: SleepTimerState = SleepTimerState(),
    val downloadState: EpisodeDownloadState = EpisodeDownloadState(),
)

class PlayerViewModel(
    private val episodeId: String,
    private val settingsStore: SettingsStore,
    private val episodeRepository: EpisodeRepository,
    private val playbackControllerManager: PlaybackControllerManager,
    private val sleepTimerCoordinator: SleepTimerCoordinator,
    private val downloadManager: EpisodeDownloadManager,
) : ViewModel() {

    private val episodeFlow = MutableStateFlow<Episode?>(null)
    private val activeLangFlow = MutableStateFlow<String?>(null)
    private val isLoadingEpisode = MutableStateFlow(true)
    private val isOfflineSource = MutableStateFlow(false)

    val uiState: StateFlow<PlayerUiState> = combine(
        activeLangFlow,
        episodeFlow,
        isLoadingEpisode,
        isOfflineSource,
        combine(
            playbackControllerManager.snapshot,
            sleepTimerCoordinator.state,
            downloadManager.observeDownloadWork(episodeId),
            episodeRepository.downloadedIdsByLang,
        ) { playback, timer, workDownload, downloadedMap ->
            CombinedPlayerState(playback, timer, workDownload, downloadedMap)
        },
    ) { lang, episode, loading, offlineSource, combined ->
        val isSavedOnDisk = lang != null && episode != null &&
            episode.id in combined.downloadedMap[lang].orEmpty()

        val effectiveDownload = when {
            isSavedOnDisk -> EpisodeDownloadState(
                status = DownloadStatus.DOWNLOADED,
                progressPercent = 100,
            )
            combined.workDownload.status == DownloadStatus.DOWNLOADED && !isSavedOnDisk -> {
                EpisodeDownloadState(status = DownloadStatus.NOT_DOWNLOADED, progressPercent = 0)
            }
            else -> combined.workDownload
        }

        PlayerUiState(
            activeLang = lang,
            episode = episode,
            isLoadingEpisode = loading,
            isOfflineSource = isSavedOnDisk || offlineSource,
            playback = combined.playback,
            sleepTimer = combined.timer,
            downloadState = effectiveDownload,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = PlayerUiState(),
    )

    init {
        viewModelScope.launch {
            val lang = settingsStore.settingsFlow.first().selectedLang
            activeLangFlow.value = lang
            if (lang.isNullOrBlank()) {
                isLoadingEpisode.value = false
                return@launch
            }
            val found = episodeRepository.findEpisode(lang, episodeId)
            episodeFlow.value = found
            isLoadingEpisode.value = false

            if (found != null) {
                startEpisodePlayback(lang, found)
            }
        }
    }

    fun retryPlayback() {
        val lang = activeLangFlow.value ?: return
        val episode = episodeFlow.value ?: return
        startEpisodePlayback(lang, episode)
    }

    private fun startEpisodePlayback(lang: String, episode: Episode) {
        when (val source = episodeRepository.resolvePlayableSource(lang, episode)) {
            is PlayableSource.LocalFile -> {
                isOfflineSource.value = true
                playbackControllerManager.playOrResumeEpisode(episode, source.uri)
            }
            is PlayableSource.RemoteStream -> {
                isOfflineSource.value = false
                playbackControllerManager.playOrResumeEpisode(episode, source.uri)
            }
        }
    }

    fun togglePlayPause() {
        val currentLoaded = playbackControllerManager.snapshot.value.currentEpisodeId
        if (currentLoaded != episodeId) {
            retryPlayback()
        } else {
            playbackControllerManager.togglePlayPause()
        }
    }

    fun seekTo(positionMs: Long) {
        playbackControllerManager.seekTo(positionMs)
    }

    fun seekBy(deltaMs: Long) {
        playbackControllerManager.seekBy(deltaMs)
    }

    fun setSleepTimerMinutes(minutes: Int?) {
        if (minutes == null) {
            sleepTimerCoordinator.cancelTimer()
        } else {
            sleepTimerCoordinator.startTimer(minutes)
        }
    }

    fun downloadEpisode() {
        val lang = activeLangFlow.value ?: return
        val episode = episodeFlow.value ?: return
        downloadManager.enqueueDownload(lang, episode)
    }

    fun cancelOrRemoveDownload() {
        val lang = activeLangFlow.value ?: return
        val episode = episodeFlow.value ?: return
        downloadManager.cancelDownload(episode.id)
        episodeRepository.deleteDownload(lang, episode)
        isOfflineSource.value = false
    }

    private data class CombinedPlayerState(
        val playback: PlaybackSnapshot,
        val timer: SleepTimerState,
        val workDownload: EpisodeDownloadState,
        val downloadedMap: Map<String, Set<String>>,
    )
}
