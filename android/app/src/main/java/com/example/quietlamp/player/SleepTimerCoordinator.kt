package com.example.quietlamp.player

import androidx.media3.common.Player
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class SleepTimerState(
    val selectedMinutes: Int? = null,
    val remainingSeconds: Int = 0,
    val justFinished: Boolean = false,
) {
    val isActive: Boolean get() = selectedMinutes != null && remainingSeconds > 0
}

class SleepTimerCoordinator(
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate,
) {

    private val scope = CoroutineScope(SupervisorJob() + dispatcher)
    private var timerJob: Job? = null
    private var attachedPlayer: Player? = null

    private val _state = MutableStateFlow(SleepTimerState())
    val state: StateFlow<SleepTimerState> = _state.asStateFlow()

    fun attachPlayer(player: Player) {
        attachedPlayer = player
    }

    fun detachPlayer(player: Player) {
        if (attachedPlayer === player) {
            attachedPlayer = null
        }
    }

    fun startTimer(minutes: Int) {
        timerJob?.cancel()
        val totalSeconds = (minutes * 60).coerceAtLeast(1)
        _state.value = SleepTimerState(
            selectedMinutes = minutes,
            remainingSeconds = totalSeconds,
            justFinished = false,
        )

        timerJob = scope.launch {
            var remaining = totalSeconds
            while (remaining > 0) {
                delay(1_000L)
                remaining -= 1
                _state.value = _state.value.copy(remainingSeconds = remaining)

                val player = attachedPlayer
                if (player != null && remaining in 1..2 && player.isPlaying) {
                    player.volume = remaining / 3f
                }
            }

            attachedPlayer?.let { player ->
                if (player.isPlaying) {
                    player.pause()
                }
                player.volume = 1f
            }

            _state.value = SleepTimerState(
                selectedMinutes = null,
                remainingSeconds = 0,
                justFinished = true,
            )
        }
    }

    fun cancelTimer() {
        timerJob?.cancel()
        timerJob = null
        attachedPlayer?.volume = 1f
        _state.value = SleepTimerState()
    }

    fun clearFinishedNotice() {
        if (_state.value.justFinished) {
            _state.value = _state.value.copy(justFinished = false)
        }
    }

    companion object {
        val PRESET_MINUTES = listOf(5, 10, 20)
    }
}
