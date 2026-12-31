package com.example.quietlamp.worker

import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar

class DailyReminderSchedulerTest {

    @Test
    fun schedulesSameDayWhenTargetTimeIsInFuture() {
        val now = Calendar.getInstance().apply {
            set(2026, Calendar.DECEMBER, 31, 20, 30, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis

        val delayMs = DailyReminderScheduler.computeNextDelayMillis(
            nowMillis = now,
            hour = 21,
            minute = 0,
        )

        assertEquals(30L * 60L * 1_000L, delayMs)
    }

    @Test
    fun rollsOverToNextDayWhenTargetTimePassed() {
        val now = Calendar.getInstance().apply {
            set(2026, Calendar.DECEMBER, 31, 21, 5, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis

        val delayMs = DailyReminderScheduler.computeNextDelayMillis(
            nowMillis = now,
            hour = 21,
            minute = 0,
        )

        val expectedMs = ((23L * 60L) + 55L) * 60L * 1_000L
        assertEquals(expectedMs, delayMs)
    }

    @Test
    fun rollsOverToNextDayAtExactBoundary() {
        val now = Calendar.getInstance().apply {
            set(2026, Calendar.DECEMBER, 31, 21, 0, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis

        val delayMs = DailyReminderScheduler.computeNextDelayMillis(
            nowMillis = now,
            hour = 21,
            minute = 0,
        )

        assertEquals(24L * 60L * 60L * 1_000L, delayMs)
    }
}
