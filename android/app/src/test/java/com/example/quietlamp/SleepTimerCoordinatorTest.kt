package com.example.quietlamp.player

import androidx.media3.common.Player
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.lang.reflect.Proxy

@OptIn(ExperimentalCoroutinesApi::class)
class SleepTimerCoordinatorTest {

    @Test
    fun countdownFadesAndPausesPlayerWhenFinished() = runTest {
        val dispatcher = StandardTestDispatcher(testScheduler)
        val coordinator = SleepTimerCoordinator(dispatcher)

        var playing = true
        var pauseCount = 0
        val observedVolumes = mutableListOf<Float>()

        val fakePlayer = Proxy.newProxyInstance(
            Player::class.java.classLoader,
            arrayOf(Player::class.java),
        ) { _, method, args ->
            when (method.name) {
                "isPlaying" -> playing
                "pause" -> {
                    playing = false
                    pauseCount += 1
                    Unit
                }
                "setVolume" -> {
                    observedVolumes.add(args[0] as Float)
                    Unit
                }
                "getVolume" -> observedVolumes.lastOrNull() ?: 1f
                else -> null
            }
        } as Player

        coordinator.attachPlayer(fakePlayer)
        coordinator.startTimer(5)
        runCurrent()

        assertTrue(coordinator.state.value.isActive)
        assertEquals(300, coordinator.state.value.remainingSeconds)

        advanceTimeBy(60_000L)
        runCurrent()
        assertEquals(240, coordinator.state.value.remainingSeconds)

        // Advance remaining 4 minutes to complete the 5-minute sleep timer
        advanceTimeBy(240_000L)
        runCurrent()

        assertFalse(coordinator.state.value.isActive)
        assertTrue(coordinator.state.value.justFinished)
        assertNull(coordinator.state.value.selectedMinutes)
        assertEquals(1, pauseCount)
        assertFalse(playing)
        // Final volume restored to 1f after fade-out
        assertEquals(1f, observedVolumes.last())
    }

    @Test
    fun cancelTimerStopsCountdownAndResetsState() = runTest {
        val dispatcher = StandardTestDispatcher(testScheduler)
        val coordinator = SleepTimerCoordinator(dispatcher)

        coordinator.startTimer(10)
        runCurrent()
        assertEquals(600, coordinator.state.value.remainingSeconds)

        advanceTimeBy(5_000L)
        runCurrent()
        assertEquals(595, coordinator.state.value.remainingSeconds)

        coordinator.cancelTimer()
        assertFalse(coordinator.state.value.isActive)
        assertNull(coordinator.state.value.selectedMinutes)
        assertEquals(0, coordinator.state.value.remainingSeconds)
    }
}
