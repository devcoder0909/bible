package com.example.quietlamp.ui.screens.player

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.quietlamp.R
import com.example.quietlamp.player.SleepTimerCoordinator
import com.example.quietlamp.ui.theme.formatClockMillis
import com.example.quietlamp.ui.theme.formatCountdownSeconds
import com.example.quietlamp.worker.DownloadStatus

@Composable
fun PlayerScreen(
    viewModel: PlayerViewModel,
    onBack: () -> Unit,
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    PlayerContent(
        uiState = uiState,
        onBack = onBack,
        onSeekTo = viewModel::seekTo,
        onSeekBy = viewModel::seekBy,
        onTogglePlayPause = viewModel::togglePlayPause,
        onRetryPlayback = viewModel::retryPlayback,
        onSelectSleepMinutes = viewModel::setSleepTimerMinutes,
        onDownload = viewModel::downloadEpisode,
        onRemoveOrCancelDownload = viewModel::cancelOrRemoveDownload,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun PlayerContent(
    uiState: PlayerUiState,
    onBack: () -> Unit,
    onSeekTo: (Long) -> Unit,
    onSeekBy: (Long) -> Unit,
    onTogglePlayPause: () -> Unit,
    onRetryPlayback: () -> Unit,
    onSelectSleepMinutes: (Int?) -> Unit,
    onDownload: () -> Unit,
    onRemoveOrCancelDownload: () -> Unit,
) {

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background,
                    titleContentColor = MaterialTheme.colorScheme.onBackground,
                ),
                navigationIcon = {
                    IconButton(
                        onClick = onBack,
                        modifier = Modifier.defaultMinSize(minWidth = 48.dp, minHeight = 48.dp),
                    ) {
                        Icon(
                            painter = painterResource(R.drawable.ic_arrow_back),
                            contentDescription = stringResource(R.string.cd_back),
                        )
                    }
                },
                title = {
                    Text(
                        text = stringResource(R.string.player_title),
                        style = MaterialTheme.typography.titleLarge,
                    )
                },
            )
        },
    ) { innerPadding ->
        val episode = uiState.episode
        when {
            uiState.isLoadingEpisode -> {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                    contentAlignment = Alignment.Center,
                ) {
                    CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                }
            }

            episode == null -> {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                        .padding(24.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = stringResource(R.string.episode_not_found),
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onBackground,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = onBack,
                            modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                        ) {
                            Text(text = stringResource(R.string.cd_back))
                        }
                    }
                }
            }

            else -> {
                val isCurrentEpisode = uiState.playback.currentEpisodeId == episode.id
                val totalMs = if (isCurrentEpisode && uiState.playback.durationMs > 0L) {
                    uiState.playback.durationMs
                } else {
                    episode.durationSec * 1_000L
                }
                val livePositionMs = if (isCurrentEpisode) uiState.playback.positionMs else 0L
                var dragPositionMs by remember(episode.id) { mutableStateOf<Float?>(null) }
                val displayedPositionMs = dragPositionMs?.toLong() ?: livePositionMs

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 24.dp, vertical = 16.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        modifier = Modifier.size(104.dp),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                painter = painterResource(R.drawable.ic_bedtime),
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(52.dp),
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(20.dp))

                    Text(
                        text = stringResource(episode.mood.labelRes),
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = episode.title,
                        style = MaterialTheme.typography.headlineMedium,
                        color = MaterialTheme.colorScheme.onBackground,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = stringResource(
                            if (uiState.isOfflineSource) {
                                R.string.source_offline_label
                            } else {
                                R.string.source_stream_label
                            },
                        ),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.secondary,
                    )

                    Spacer(modifier = Modifier.height(24.dp))

                    val maxSlider = totalMs.coerceAtLeast(1_000L).toFloat()
                    Slider(
                        value = displayedPositionMs.coerceIn(0L, totalMs.coerceAtLeast(1_000L)).toFloat(),
                        onValueChange = { dragPositionMs = it },
                        onValueChangeFinished = {
                            dragPositionMs?.let { target ->
                                onSeekTo(target.toLong())
                            }
                            dragPositionMs = null
                        },
                        valueRange = 0f..maxSlider,
                        modifier = Modifier.fillMaxWidth(),
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = formatClockMillis(displayedPositionMs),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = formatClockMillis(totalMs),
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }

                    Spacer(modifier = Modifier.height(20.dp))

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(24.dp),
                    ) {
                        IconButton(
                            onClick = { onSeekBy(-10_000L) },
                            modifier = Modifier.size(56.dp),
                        ) {
                            Icon(
                                painter = painterResource(R.drawable.ic_replay_10),
                                contentDescription = stringResource(R.string.cd_replay_10),
                                tint = MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.size(34.dp),
                            )
                        }

                        val isPlaying = isCurrentEpisode && uiState.playback.isPlaying
                        FilledIconButton(
                            onClick = onTogglePlayPause,
                            modifier = Modifier.size(76.dp),
                            colors = IconButtonDefaults.filledIconButtonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary,
                            ),
                        ) {
                            if (isCurrentEpisode && uiState.playback.isBuffering && !isPlaying) {
                                CircularProgressIndicator(
                                    color = MaterialTheme.colorScheme.onPrimary,
                                    modifier = Modifier.size(32.dp),
                                    strokeWidth = 3.dp,
                                )
                            } else {
                                Icon(
                                    painter = painterResource(
                                        if (isPlaying) R.drawable.ic_pause else R.drawable.ic_play,
                                    ),
                                    contentDescription = stringResource(
                                        if (isPlaying) R.string.cd_pause else R.string.cd_play,
                                    ),
                                    modifier = Modifier.size(38.dp),
                                )
                            }
                        }

                        IconButton(
                            onClick = { onSeekBy(10_000L) },
                            modifier = Modifier.size(56.dp),
                        ) {
                            Icon(
                                painter = painterResource(R.drawable.ic_forward_10),
                                contentDescription = stringResource(R.string.cd_forward_10),
                                tint = MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.size(34.dp),
                            )
                        }
                    }

                    if (isCurrentEpisode && uiState.playback.hasPlaybackError) {
                        Spacer(modifier = Modifier.height(18.dp))
                        Card(
                            colors = CardDefaults.cardColors(
                                containerColor = MaterialTheme.colorScheme.surfaceVariant,
                            ),
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                Text(
                                    text = stringResource(R.string.player_error_load),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.error,
                                    textAlign = TextAlign.Center,
                                )
                                Spacer(modifier = Modifier.height(10.dp))
                                TextButton(onClick = onRetryPlayback) {
                                    Text(text = stringResource(R.string.action_retry))
                                }
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(28.dp))

                    SleepTimerCard(
                        selectedMinutes = uiState.sleepTimer.selectedMinutes,
                        remainingSeconds = uiState.sleepTimer.remainingSeconds,
                        justFinished = uiState.sleepTimer.justFinished,
                        onSelectMinutes = onSelectSleepMinutes,
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    DownloadCard(
                        downloadStatus = uiState.downloadState.status,
                        progressPercent = uiState.downloadState.progressPercent,
                        onDownload = onDownload,
                        onRemoveOrCancel = onRemoveOrCancelDownload,
                    )
                }
            }
        }
    }
}

@Composable
private fun SleepTimerCard(
    selectedMinutes: Int?,
    remainingSeconds: Int,
    justFinished: Boolean,
    onSelectMinutes: (Int?) -> Unit,
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface,
        ),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = stringResource(R.string.sleep_timer_heading),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                when {
                    selectedMinutes != null && remainingSeconds > 0 -> {
                        Text(
                            text = stringResource(
                                R.string.sleep_timer_remaining,
                                formatCountdownSeconds(remainingSeconds),
                            ),
                            style = MaterialTheme.typography.labelLarge,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                    justFinished -> {
                        Text(
                            text = stringResource(R.string.sleep_timer_finished),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.secondary,
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(
                    selected = selectedMinutes == null,
                    onClick = { onSelectMinutes(null) },
                    label = {
                        Text(
                            text = stringResource(R.string.sleep_timer_off),
                            style = MaterialTheme.typography.labelMedium,
                        )
                    },
                    modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                )
                SleepTimerCoordinator.PRESET_MINUTES.forEach { mins ->
                    FilterChip(
                        selected = selectedMinutes == mins,
                        onClick = { onSelectMinutes(mins) },
                        label = {
                            Text(
                                text = stringResource(R.string.sleep_timer_minutes, mins),
                                style = MaterialTheme.typography.labelMedium,
                            )
                        },
                        modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun DownloadCard(
    downloadStatus: DownloadStatus,
    progressPercent: Int,
    onDownload: () -> Unit,
    onRemoveOrCancel: () -> Unit,
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface,
        ),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            when (downloadStatus) {
                DownloadStatus.NOT_DOWNLOADED -> {
                    Button(
                        onClick = onDownload,
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 52.dp),
                    ) {
                        Icon(
                            painter = painterResource(R.drawable.ic_download),
                            contentDescription = null,
                            modifier = Modifier.size(20.dp),
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(text = stringResource(R.string.download_action))
                    }
                }

                DownloadStatus.DOWNLOADING -> {
                    Text(
                        text = stringResource(R.string.downloading_progress, progressPercent),
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    LinearProgressIndicator(
                        progress = { (progressPercent / 100f).coerceIn(0f, 1f) },
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    TextButton(
                        onClick = onRemoveOrCancel,
                        modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                    ) {
                        Text(text = stringResource(R.string.action_cancel))
                    }
                }

                DownloadStatus.DOWNLOADED -> {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                painter = painterResource(R.drawable.ic_check_circle),
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.secondary,
                                modifier = Modifier.size(22.dp),
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = stringResource(R.string.downloaded_ready),
                                style = MaterialTheme.typography.bodyLarge,
                                color = MaterialTheme.colorScheme.secondary,
                            )
                        }
                        OutlinedButton(
                            onClick = onRemoveOrCancel,
                            modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                            colors = ButtonDefaults.outlinedButtonColors(
                                contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            ),
                        ) {
                            Icon(
                                painter = painterResource(R.drawable.ic_delete),
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(text = stringResource(R.string.delete_download))
                        }
                    }
                }

                DownloadStatus.FAILED -> {
                    Button(
                        onClick = onDownload,
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 52.dp),
                    ) {
                        Text(text = stringResource(R.string.download_failed))
                    }
                }
            }
        }
    }
}
