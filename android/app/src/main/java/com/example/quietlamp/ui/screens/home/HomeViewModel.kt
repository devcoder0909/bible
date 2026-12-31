package com.example.quietlamp.ui.screens.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.quietlamp.data.local.SettingsStore
import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.model.Mood
import com.example.quietlamp.data.repository.EpisodeRepository
import com.example.quietlamp.player.PlaybackControllerManager
import com.example.quietlamp.player.PlaybackSnapshot
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class HomeUiState(
    val activeLang: String? = null,
    val selectedMood: Mood? = null,
    val episodes: List<Episode> = emptyList(),
    val downloadedIds: Set<String> = emptySet(),
    val isLoading: Boolean = true,
    val isRefreshing: Boolean = false,
    val isShowingCachedOffline: Boolean = false,
    val hasErrorWithoutData: Boolean = false,
) {
    val groupedEpisodes: Map<Mood, List<Episode>>
        get() {
            val filtered = if (selectedMood == null) {
                episodes
            } else {
                episodes.filter { it.mood == selectedMood }
            }
            return filtered.groupBy { it.mood }
        }
}

class HomeViewModel(
    private val settingsStore: SettingsStore,
    private val episodeRepository: EpisodeRepository,
    private val playbackControllerManager: PlaybackControllerManager,
) : ViewModel() {

    private val selectedMood = MutableStateFlow<Mood?>(null)
    private val episodesState = MutableStateFlow<List<Episode>>(emptyList())
    private val isLoading = MutableStateFlow(true)
    private val isRefreshing = MutableStateFlow(false)
    private val isShowingCachedOffline = MutableStateFlow(false)
    private val hasErrorWithoutData = MutableStateFlow(false)
    private val currentLangFlow = settingsStore.settingsFlow
        .map { it.selectedLang }
        .distinctUntilChanged()

    val playbackSnapshot: StateFlow<PlaybackSnapshot> = playbackControllerManager.snapshot

    val uiState: StateFlow<HomeUiState> = combine(
        currentLangFlow,
        selectedMood,
        episodesState,
        episodeRepository.downloadedIdsByLang,
        combine(
            isLoading,
            isRefreshing,
            isShowingCachedOffline,
            hasErrorWithoutData,
        ) { loading, refreshing, cachedOffline, errorNoData ->
            LoadingFlags(loading, refreshing, cachedOffline, errorNoData)
        },
    ) { lang, mood, episodes, downloadedMap, flags ->
        HomeUiState(
            activeLang = lang,
            selectedMood = mood,
            episodes = episodes,
            downloadedIds = if (lang != null) downloadedMap[lang].orEmpty() else emptySet(),
            isLoading = flags.loading,
            isRefreshing = flags.refreshing,
            isShowingCachedOffline = flags.cachedOffline,
            hasErrorWithoutData = flags.errorNoData,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState(),
    )

    private var activeLang: String? = null

    init {
        viewModelScope.launch {
            currentLangFlow.collect { lang ->
                if (!lang.isNullOrBlank() && lang != activeLang) {
                    activeLang = lang
                    loadForLanguage(lang, forceRefresh = false)
                }
            }
        }
    }

    fun selectMood(mood: Mood?) {
        selectedMood.value = mood
    }

    fun refresh() {
        val lang = activeLang ?: return
        viewModelScope.launch {
            loadForLanguage(lang, forceRefresh = true)
        }
    }

    fun toggleMiniPlayerPlayPause() {
        playbackControllerManager.togglePlayPause()
    }

    private suspend fun loadForLanguage(lang: String, forceRefresh: Boolean) {
        val cached = episodeRepository.getCachedEpisodes(lang)
        if (cached.isNotEmpty() && !forceRefresh) {
            episodesState.value = cached
            isLoading.value = false
            isRefreshing.value = true
        } else if (cached.isEmpty()) {
            episodesState.value = emptyList()
            isLoading.value = true
            isRefreshing.value = false
        } else {
            isRefreshing.value = true
        }
        hasErrorWithoutData.value = false

        val remoteResult = episodeRepository.fetchAndCacheEpisodes(lang)
        isLoading.value = false
        isRefreshing.value = false

        remoteResult.onSuccess { fresh ->
            episodesState.value = fresh
            isShowingCachedOffline.value = false
            hasErrorWithoutData.value = false
        }.onFailure {
            if (cached.isNotEmpty() || episodesState.value.isNotEmpty()) {
                isShowingCachedOffline.value = true
                hasErrorWithoutData.value = false
            } else {
                isShowingCachedOffline.value = false
                hasErrorWithoutData.value = true
            }
        }
    }

    private data class LoadingFlags(
        val loading: Boolean,
        val refreshing: Boolean,
        val cachedOffline: Boolean,
        val errorNoData: Boolean,
    )
}
