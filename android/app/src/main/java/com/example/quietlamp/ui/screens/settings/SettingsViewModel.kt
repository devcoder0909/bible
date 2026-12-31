package com.example.quietlamp.ui.screens.settings

import android.content.Context
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.quietlamp.data.local.AppSettings
import com.example.quietlamp.data.local.LanguageCatalog
import com.example.quietlamp.data.local.SettingsStore
import com.example.quietlamp.data.model.LanguageOption
import com.example.quietlamp.worker.DailyReminderScheduler
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class SettingsViewModel(
    private val appContext: Context,
    private val languageCatalog: LanguageCatalog,
    private val settingsStore: SettingsStore,
) : ViewModel() {

    val languages: List<LanguageOption> = languageCatalog.getSupportedLanguages()

    val settings: StateFlow<AppSettings> = settingsStore.settingsFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = AppSettings(),
    )

    fun languageLabelFor(code: String?): String = languageCatalog.labelFor(code)

    fun changeLanguage(langCode: String) {
        viewModelScope.launch {
            settingsStore.setSelectedLang(langCode)
            AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(langCode))
        }
    }

    fun setReminderEnabled(enabled: Boolean) {
        viewModelScope.launch {
            settingsStore.setReminderEnabled(enabled)
            val current = settings.value
            if (enabled) {
                DailyReminderScheduler.scheduleNext(
                    context = appContext,
                    hour = current.reminderHour,
                    minute = current.reminderMinute,
                )
            } else {
                DailyReminderScheduler.cancel(appContext)
            }
        }
    }

    fun setReminderTime(hour: Int, minute: Int) {
        viewModelScope.launch {
            settingsStore.setReminderTime(hour, minute)
            if (settings.value.reminderEnabled) {
                DailyReminderScheduler.scheduleNext(
                    context = appContext,
                    hour = hour,
                    minute = minute,
                )
            }
        }
    }
}
