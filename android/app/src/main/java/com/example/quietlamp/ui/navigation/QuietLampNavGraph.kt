package com.example.quietlamp.ui.navigation

import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.quietlamp.di.AppContainer
import com.example.quietlamp.ui.screens.home.HomeScreen
import com.example.quietlamp.ui.screens.home.HomeViewModel
import com.example.quietlamp.ui.screens.language.LanguageSelectScreen
import com.example.quietlamp.ui.screens.language.LanguageSelectViewModel
import com.example.quietlamp.ui.screens.player.PlayerScreen
import com.example.quietlamp.ui.screens.player.PlayerViewModel
import com.example.quietlamp.ui.screens.settings.SettingsScreen
import com.example.quietlamp.ui.screens.settings.SettingsViewModel
import com.example.quietlamp.ui.theme.viewModelFactory

private object Routes {
    const val LANGUAGE = "language"
    const val HOME = "home"
    const val PLAYER = "player/{episodeId}"
    const val SETTINGS = "settings"

    fun playerRoute(episodeId: String): String = "player/${Uri.encode(episodeId)}"
}

@Composable
fun QuietLampNavGraph(
    container: AppContainer,
    initialHasLanguage: Boolean,
    currentLang: String?,
) {
    val navController = rememberNavController()
    val startDestination = if (initialHasLanguage) Routes.HOME else Routes.LANGUAGE
    val appContext = LocalContext.current.applicationContext

    NavHost(
        navController = navController,
        startDestination = startDestination,
    ) {
        composable(Routes.LANGUAGE) {
            val vm: LanguageSelectViewModel = viewModel(
                factory = viewModelFactory {
                    LanguageSelectViewModel(
                        languageCatalog = container.languageCatalog,
                        settingsStore = container.settingsStore,
                    )
                },
            )
            LanguageSelectScreen(
                languages = vm.languages,
                onSelectLanguage = { langCode ->
                    vm.selectLanguage(langCode) {
                        navController.navigate(Routes.HOME) {
                            popUpTo(Routes.LANGUAGE) { inclusive = true }
                            launchSingleTop = true
                        }
                    }
                },
            )
        }

        composable(Routes.HOME) {
            val vm: HomeViewModel = viewModel(
                factory = viewModelFactory {
                    HomeViewModel(
                        settingsStore = container.settingsStore,
                        episodeRepository = container.episodeRepository,
                        playbackControllerManager = container.playbackControllerManager,
                    )
                },
            )
            HomeScreen(
                viewModel = vm,
                onOpenEpisode = { episodeId ->
                    navController.navigate(Routes.playerRoute(episodeId))
                },
                onOpenSettings = {
                    navController.navigate(Routes.SETTINGS)
                },
            )
        }

        composable(
            route = Routes.PLAYER,
            arguments = listOf(navArgument("episodeId") { type = NavType.StringType }),
        ) { entry ->
            val episodeId = Uri.decode(entry.arguments?.getString("episodeId").orEmpty())
            val vm: PlayerViewModel = viewModel(
                key = "player_${currentLang.orEmpty()}_$episodeId",
                factory = viewModelFactory {
                    PlayerViewModel(
                        episodeId = episodeId,
                        settingsStore = container.settingsStore,
                        episodeRepository = container.episodeRepository,
                        playbackControllerManager = container.playbackControllerManager,
                        sleepTimerCoordinator = container.sleepTimerCoordinator,
                        downloadManager = container.downloadManager,
                    )
                },
            )
            PlayerScreen(
                viewModel = vm,
                onBack = { navController.popBackStack() },
            )
        }

        composable(Routes.SETTINGS) {
            val vm: SettingsViewModel = viewModel(
                factory = viewModelFactory {
                    SettingsViewModel(
                        appContext = appContext,
                        languageCatalog = container.languageCatalog,
                        settingsStore = container.settingsStore,
                    )
                },
            )
            SettingsScreen(
                viewModel = vm,
                onBack = { navController.popBackStack() },
            )
        }
    }
}
