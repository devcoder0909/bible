package com.example.quietlamp.ui.theme

import android.content.Context
import android.text.format.DateFormat
import com.example.quietlamp.R
import java.util.Calendar
import java.util.Locale

fun formatClockMillis(ms: Long): String {
    val totalSec = (ms.coerceAtLeast(0L) / 1_000L).toInt()
    val hours = totalSec / 3600
    val minutes = (totalSec % 3600) / 60
    val seconds = totalSec % 60
    return if (hours > 0) {
        String.format(Locale.getDefault(), "%d:%02d:%02d", hours, minutes, seconds)
    } else {
        String.format(Locale.getDefault(), "%02d:%02d", minutes, seconds)
    }
}

fun formatCountdownSeconds(seconds: Int): String {
    val safe = seconds.coerceAtLeast(0)
    val mins = safe / 60
    val secs = safe % 60
    return String.format(Locale.getDefault(), "%02d:%02d", mins, secs)
}

fun formatEpisodeDuration(context: Context, durationSec: Int): String {
    val safe = durationSec.coerceAtLeast(0)
    val mins = safe / 60
    val secs = safe % 60
    return if (mins > 0) {
        context.getString(R.string.duration_min_sec, mins, secs)
    } else {
        context.getString(R.string.duration_sec_only, secs)
    }
}

fun formatReminderTime(context: Context, hour: Int, minute: Int): String {
    val cal = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
        set(Calendar.MINUTE, minute.coerceIn(0, 59))
    }
    return DateFormat.getTimeFormat(context).format(cal.time)
}
