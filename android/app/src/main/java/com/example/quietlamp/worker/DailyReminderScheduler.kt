package com.example.quietlamp.worker

import android.content.Context
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import java.util.Calendar
import java.util.concurrent.TimeUnit

object DailyReminderScheduler {

    const val UNIQUE_WORK_NAME = "quietlamp_daily_reminder"

    fun scheduleNext(
        context: Context,
        hour: Int,
        minute: Int,
        nowMillis: Long = System.currentTimeMillis(),
    ) {
        val delayMs = computeNextDelayMillis(
            nowMillis = nowMillis,
            hour = hour,
            minute = minute,
        )
        val request = OneTimeWorkRequestBuilder<DailyReminderWorker>()
            .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
            .build()

        WorkManager.getInstance(context).enqueueUniqueWork(
            UNIQUE_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            request,
        )
    }

    fun cancel(context: Context) {
        WorkManager.getInstance(context).cancelUniqueWork(UNIQUE_WORK_NAME)
    }

    internal fun computeNextDelayMillis(
        nowMillis: Long,
        hour: Int,
        minute: Int,
    ): Long {
        val safeHour = hour.coerceIn(0, 23)
        val safeMinute = minute.coerceIn(0, 59)

        val target = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            set(Calendar.HOUR_OF_DAY, safeHour)
            set(Calendar.MINUTE, safeMinute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }

        if (target.timeInMillis <= nowMillis) {
            target.add(Calendar.DAY_OF_YEAR, 1)
        }

        return (target.timeInMillis - nowMillis).coerceAtLeast(1_000L)
    }
}
