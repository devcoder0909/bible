package com.example.quietlamp.worker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.example.quietlamp.QuietLampApplication
import com.example.quietlamp.notification.ReminderNotifier
import kotlinx.coroutines.flow.first

class DailyReminderWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val container = (applicationContext as QuietLampApplication).container
        val settings = container.settingsStore.settingsFlow.first()

        if (!settings.reminderEnabled) {
            return Result.success()
        }

        ReminderNotifier.showBedtimeReminder(
            context = applicationContext,
            languageCatalog = container.languageCatalog,
            langCode = settings.selectedLang,
        )

        DailyReminderScheduler.scheduleNext(
            context = applicationContext,
            hour = settings.reminderHour,
            minute = settings.reminderMinute,
        )

        return Result.success()
    }
}
