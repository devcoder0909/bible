package com.example.quietlamp.ui.screens.language

import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.quietlamp.data.local.LanguageCatalog
import com.example.quietlamp.data.local.SettingsStore
import com.example.quietlamp.data.model.LanguageOption
import kotlinx.coroutines.launch

class LanguageSelectViewModel(
    private val languageCatalog: LanguageCatalog,
    private val settingsStore: SettingsStore,
) : ViewModel() {

    val languages: List<LanguageOption> = languageCatalog.getSupportedLanguages()

    fun selectLanguage(langCode: String, onSaved: () -> Unit) {
        viewModelScope.launch {
            settingsStore.setSelectedLang(langCode)
            onSaved()
            AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(langCode))
        }
    }
}
