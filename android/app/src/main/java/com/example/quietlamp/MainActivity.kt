package com.example.quietlamp

import android.graphics.Color
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.core.os.LocaleListCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.quietlamp.data.local.AppSettings
import com.example.quietlamp.ui.navigation.QuietLampNavGraph
import com.example.quietlamp.ui.theme.QuietLampTheme
import kotlinx.coroutines.flow.first

class MainActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
        )
        super.onCreate(savedInstanceState)

        val container = (application as QuietLampApplication).container
        container.playbackControllerManager.ensureConnected()

        setContent {
            var initialSettings by remember { mutableStateOf<AppSettings?>(null) }
            val liveSettings by container.settingsStore.settingsFlow
                .collectAsStateWithLifecycle(initialValue = null)

            LaunchedEffect(Unit) {
                val loaded = container.settingsStore.settingsFlow.first()
                val savedLang = loaded.selectedLang
                if (!savedLang.isNullOrBlank()) {
                    val currentTags = AppCompatDelegate.getApplicationLocales().toLanguageTags()
                    if (!currentTags.equals(savedLang, ignoreCase = true)) {
                        AppCompatDelegate.setApplicationLocales(
                            LocaleListCompat.forLanguageTags(savedLang),
                        )
                    }
                }
                initialSettings = loaded
            }

            QuietLampTheme {
                val readySettings = initialSettings
                if (readySettings == null) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(MaterialTheme.colorScheme.background),
                        contentAlignment = Alignment.Center,
                    ) {
                        CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                    }
                } else {
                    QuietLampNavGraph(
                        container = container,
                        initialHasLanguage = !readySettings.selectedLang.isNullOrBlank(),
                        currentLang = liveSettings?.selectedLang ?: readySettings.selectedLang,
                    )
                }
            }
        }
    }
}
