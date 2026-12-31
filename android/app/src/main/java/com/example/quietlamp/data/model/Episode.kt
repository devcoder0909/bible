package com.example.quietlamp.data.model

import androidx.annotation.StringRes
import androidx.compose.runtime.Immutable
import com.example.quietlamp.R

enum class Mood(
    val key: String,
    @param:StringRes val labelRes: Int,
) {
    CANT_SLEEP("cant_sleep", R.string.mood_cant_sleep),
    WORRY("worry", R.string.mood_worry),
    EXAMS("exams", R.string.mood_exams),
    FAMILY("family", R.string.mood_family);

    companion object {
        fun fromKey(raw: String): Mood? =
            entries.firstOrNull { it.key.equals(raw.trim(), ignoreCase = true) }
    }
}

@Immutable
data class Episode(
    val id: String,
    val title: String,
    val mood: Mood,
    val durationSec: Int,
    val audioPath: String,
    val version: Int,
)

@Immutable
data class LanguageOption(
    val code: String,
    val nativeLabel: String,
)
