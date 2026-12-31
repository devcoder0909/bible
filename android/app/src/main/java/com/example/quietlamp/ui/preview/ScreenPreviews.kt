package com.example.quietlamp.ui.preview

import androidx.compose.runtime.Composable
import androidx.compose.ui.tooling.preview.Preview
import com.example.quietlamp.data.local.AppSettings
import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.model.LanguageOption
import com.example.quietlamp.data.model.Mood
import com.example.quietlamp.player.PlaybackSnapshot
import com.example.quietlamp.player.SleepTimerState
import com.example.quietlamp.ui.screens.home.HomeContent
import com.example.quietlamp.ui.screens.home.HomeUiState
import com.example.quietlamp.ui.screens.language.LanguageSelectScreen
import com.example.quietlamp.ui.screens.player.PlayerContent
import com.example.quietlamp.ui.screens.player.PlayerUiState
import com.example.quietlamp.ui.screens.settings.SettingsContent
import com.example.quietlamp.ui.theme.QuietLampTheme
import com.example.quietlamp.worker.DownloadStatus
import com.example.quietlamp.worker.EpisodeDownloadState

private val PreviewLanguages = listOf(
    LanguageOption(code = "ta", nativeLabel = "தமிழ்"),
    LanguageOption(code = "ml", nativeLabel = "മലയാളം"),
)

private val PreviewTamilEpisodes = listOf(
    Episode(
        id = "ta-cant-sleep-01",
        title = "மாதிரி இரவு அமைதி கதை 1",
        mood = Mood.CANT_SLEEP,
        durationSec = 4,
        audioPath = "/v1/audio/ta/sample-cant-sleep-01.wav",
        version = 1,
    ),
    Episode(
        id = "ta-worry-01",
        title = "மாதிரி மன அமைதி ஜெபம் 1",
        mood = Mood.WORRY,
        durationSec = 4,
        audioPath = "/v1/audio/ta/sample-worry-01.wav",
        version = 1,
    ),
    Episode(
        id = "ta-exams-01",
        title = "மாதிரி தேர்வு தைரிய ஜெபம் 1",
        mood = Mood.EXAMS,
        durationSec = 4,
        audioPath = "/v1/audio/ta/sample-exams-01.wav",
        version = 1,
    ),
    Episode(
        id = "ta-family-01",
        title = "மாதிரி குடும்ப இரவு ஜெபம் 1",
        mood = Mood.FAMILY,
        durationSec = 4,
        audioPath = "/v1/audio/ta/sample-family-01.wav",
        version = 1,
    ),
)

@Preview(showBackground = true, backgroundColor = 0xFF0B0E14)
@Composable
private fun LanguageSelectPreview() {
    QuietLampTheme {
        LanguageSelectScreen(
            languages = PreviewLanguages,
            onSelectLanguage = {},
        )
    }
}

@Preview(showBackground = true, backgroundColor = 0xFF0B0E14, locale = "ta")
@Composable
private fun HomeTamilPreview() {
    QuietLampTheme {
        HomeContent(
            uiState = HomeUiState(
                activeLang = "ta",
                episodes = PreviewTamilEpisodes,
                downloadedIds = setOf("ta-cant-sleep-01"),
                isLoading = false,
            ),
            playback = PlaybackSnapshot(
                currentEpisodeId = "ta-cant-sleep-01",
                currentTitle = "மாதிரி இரவு அமைதி கதை 1",
                isPlaying = true,
            ),
            onSelectMood = {},
            onRefresh = {},
            onOpenEpisode = {},
            onOpenSettings = {},
            onToggleMiniPlayerPlayPause = {},
        )
    }
}

@Preview(showBackground = true, backgroundColor = 0xFF0B0E14, locale = "ta")
@Composable
private fun PlayerTamilPreview() {
    QuietLampTheme {
        PlayerContent(
            uiState = PlayerUiState(
                activeLang = "ta",
                episode = PreviewTamilEpisodes.first(),
                isLoadingEpisode = false,
                isOfflineSource = true,
                playback = PlaybackSnapshot(
                    currentEpisodeId = "ta-cant-sleep-01",
                    currentTitle = "மாதிரி இரவு அமைதி கதை 1",
                    isPlaying = true,
                    positionMs = 2_000L,
                    durationMs = 4_000L,
                ),
                sleepTimer = SleepTimerState(
                    selectedMinutes = 10,
                    remainingSeconds = 542,
                ),
                downloadState = EpisodeDownloadState(
                    status = DownloadStatus.DOWNLOADED,
                    progressPercent = 100,
                ),
            ),
            onBack = {},
            onSeekTo = {},
            onSeekBy = {},
            onTogglePlayPause = {},
            onRetryPlayback = {},
            onSelectSleepMinutes = {},
            onDownload = {},
            onRemoveOrCancelDownload = {},
        )
    }
}

@Preview(showBackground = true, backgroundColor = 0xFF0B0E14, locale = "ml")
@Composable
private fun SettingsMalayalamPreview() {
    QuietLampTheme {
        SettingsContent(
            settings = AppSettings(
                selectedLang = "ml",
                reminderEnabled = true,
                reminderHour = 21,
                reminderMinute = 30,
            ),
            languages = PreviewLanguages,
            currentLanguageLabel = "മലയാളം",
            permissionMissingWarning = false,
            onBack = {},
            onChangeLanguage = {},
            onToggleReminder = {},
            onSetReminderTime = { _, _ -> },
        )
    }
}
