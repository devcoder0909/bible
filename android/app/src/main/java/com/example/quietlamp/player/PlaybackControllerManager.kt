package com.example.quietlamp.player

import android.content.ComponentName
import android.content.Context
import android.net.Uri
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.example.quietlamp.R
import com.example.quietlamp.data.model.Episode
import com.google.common.util.concurrent.ListenableFuture
import com.google.common.util.concurrent.MoreExecutors
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class PlaybackSnapshot(
    val currentEpisodeId: String? = null,
    val currentTitle: String = "",
    val isPlaying: Boolean = false,
    val isBuffering: Boolean = false,
    val positionMs: Long = 0L,
    val durationMs: Long = 0L,
    val hasPlaybackError: Boolean = false,
)

class PlaybackControllerManager(private val appContext: Context) {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var controllerFuture: ListenableFuture<MediaController>? = null
    private var controller: MediaController? = null
    private var progressJob: Job? = null
    private var pendingAction: ((MediaController) -> Unit)? = null

    private val _snapshot = MutableStateFlow(PlaybackSnapshot())
    val snapshot: StateFlow<PlaybackSnapshot> = _snapshot.asStateFlow()

    private val listener = object : Player.Listener {
        override fun onEvents(player: Player, events: Player.Events) {
            syncFromPlayer(player)
        }

        override fun onPlayerError(error: PlaybackException) {
            _snapshot.value = _snapshot.value.copy(
                isPlaying = false,
                isBuffering = false,
                hasPlaybackError = true,
            )
        }
    }

    fun ensureConnected() {
        if (controller != null || controllerFuture != null) return

        val token = SessionToken(
            appContext,
            ComponentName(appContext, PlaybackService::class.java),
        )
        val future = MediaController.Builder(appContext, token).buildAsync()
        controllerFuture = future

        future.addListener(
            {
                runCatching { future.get() }
                    .onSuccess { mediaController ->
                        controller = mediaController
                        mediaController.addListener(listener)
                        syncFromPlayer(mediaController)
                        pendingAction?.invoke(mediaController)
                        pendingAction = null
                    }
                    .onFailure {
                        controllerFuture = null
                    }
            },
            MoreExecutors.directExecutor(),
        )
    }

    fun playOrResumeEpisode(episode: Episode, uri: Uri) {
        val action: (MediaController) -> Unit = { mediaController ->
            val loadedId = mediaController.currentMediaItem?.mediaId
            if (loadedId == episode.id && mediaController.playbackState != Player.STATE_IDLE) {
                if (mediaController.playbackState == Player.STATE_ENDED) {
                    mediaController.seekTo(0L)
                }
                if (!mediaController.isPlaying) {
                    mediaController.play()
                }
            } else {
                val metadata = MediaMetadata.Builder()
                    .setTitle(episode.title)
                    .setArtist(appContext.getString(R.string.app_name))
                    .build()

                val mediaItem = MediaItem.Builder()
                    .setMediaId(episode.id)
                    .setUri(uri)
                    .setMediaMetadata(metadata)
                    .build()

                _snapshot.value = _snapshot.value.copy(
                    currentEpisodeId = episode.id,
                    currentTitle = episode.title,
                    hasPlaybackError = false,
                )
                mediaController.volume = 1f
                mediaController.setMediaItem(mediaItem)
                mediaController.prepare()
                mediaController.play()
            }
        }

        val current = controller
        if (current != null) {
            action(current)
        } else {
            pendingAction = action
            ensureConnected()
        }
    }

    fun togglePlayPause() {
        val current = controller ?: return
        if (current.isPlaying) {
            current.pause()
        } else {
            if (current.playbackState == Player.STATE_ENDED) {
                current.seekTo(0L)
            }
            current.volume = 1f
            current.play()
        }
    }

    fun seekTo(positionMs: Long) {
        val current = controller ?: return
        val duration = current.duration.takeIf { it > 0L } ?: Long.MAX_VALUE
        val clamped = positionMs.coerceIn(0L, duration)
        current.seekTo(clamped)
        _snapshot.value = _snapshot.value.copy(positionMs = clamped)
    }

    fun seekBy(deltaMs: Long) {
        val current = controller ?: return
        seekTo(current.currentPosition + deltaMs)
    }

    private fun syncFromPlayer(player: Player) {
        val item = player.currentMediaItem
        val duration = player.duration.takeIf { it > 0L } ?: 0L
        val pos = player.currentPosition.coerceAtLeast(0L)
        val isPlaying = player.isPlaying
        val isBuffering = player.playbackState == Player.STATE_BUFFERING

        _snapshot.value = _snapshot.value.copy(
            currentEpisodeId = item?.mediaId ?: _snapshot.value.currentEpisodeId,
            currentTitle = item?.mediaMetadata?.title?.toString() ?: _snapshot.value.currentTitle,
            isPlaying = isPlaying,
            isBuffering = isBuffering,
            positionMs = pos,
            durationMs = duration,
            hasPlaybackError = player.playerError != null,
        )

        if (isPlaying) {
            startProgressTicker(player)
        } else {
            progressJob?.cancel()
            progressJob = null
        }
    }

    private fun startProgressTicker(player: Player) {
        if (progressJob?.isActive == true) return
        progressJob = scope.launch {
            while (player.isPlaying) {
                _snapshot.value = _snapshot.value.copy(
                    positionMs = player.currentPosition.coerceAtLeast(0L),
                    durationMs = player.duration.takeIf { it > 0L } ?: _snapshot.value.durationMs,
                )
                delay(500L)
            }
        }
    }
}
