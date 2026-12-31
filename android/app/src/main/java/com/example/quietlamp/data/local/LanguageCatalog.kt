package com.example.quietlamp.data.local

import android.content.Context
import android.content.res.Configuration
import com.example.quietlamp.R
import com.example.quietlamp.data.model.LanguageOption
import java.util.Locale

class LanguageCatalog(private val appContext: Context) {

    fun getSupportedLanguages(): List<LanguageOption> {
        val codes = appContext.resources.getStringArray(R.array.supported_language_codes)
        val labels = appContext.resources.getStringArray(R.array.supported_language_labels)
        return codes.indices.mapNotNull { index ->
            val code = codes[index].trim()
            val label = labels.getOrNull(index)?.trim().orEmpty().ifEmpty { code }
            if (code.isEmpty()) null else LanguageOption(code = code, nativeLabel = label)
        }
    }

    fun labelFor(code: String?): String {
        if (code.isNullOrBlank()) return ""
        return getSupportedLanguages()
            .firstOrNull { it.code.equals(code, ignoreCase = true) }
            ?.nativeLabel
            ?: code
    }

    fun localizedContext(base: Context, langCode: String?): Context {
        if (langCode.isNullOrBlank()) return base
        val locale = Locale.forLanguageTags(langCode)
        val config = Configuration(base.resources.configuration)
        config.setLocale(locale)
        return base.createConfigurationContext(config)
    }
}
