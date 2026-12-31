import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Colors } from "./src/theme/theme";
import { AudioProvider, useAudio } from "./src/context/AudioContext";
import { fetchEpisodesForLanguage } from "./src/services/api";
import {
  initNotifications,
  syncDailyReminderNotification,
} from "./src/services/notifications";
import {
  loadCachedEpisodes,
  loadSettings,
  saveCachedEpisodes,
  saveSettings,
} from "./src/services/storage";
import { DEFAULT_SETTINGS, type AppSettings, type Episode } from "./src/types/episode";
import { LanguageSelectScreen } from "./src/screens/LanguageSelectScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { PlayerScreen } from "./src/screens/PlayerScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";

type Route =
  | { name: "language" }
  | { name: "home" }
  | { name: "player"; episodeId: string }
  | { name: "settings" };

function QuietLampRoot() {
  const { refreshDownloadedForLang } = useAudio();

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [route, setRoute] = useState<Route>({ name: "language" });
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isShowingCachedOffline, setIsShowingCachedOffline] = useState(false);
  const [hasErrorWithoutData, setHasErrorWithoutData] = useState(false);
  const [permissionWarning, setPermissionWarning] = useState(false);

  const loadTokenRef = useRef(0);

  const loadCatalogForLang = useCallback(
    async (lang: string, forceRefresh: boolean) => {
      const token = ++loadTokenRef.current;
      refreshDownloadedForLang(lang);

      const cached = await loadCachedEpisodes(lang);
      if (token !== loadTokenRef.current) return;

      if (cached.length > 0 && !forceRefresh) {
        setEpisodes(cached);
        setIsLoading(false);
        setIsRefreshing(true);
      } else if (cached.length === 0) {
        setEpisodes([]);
        setIsLoading(true);
        setIsRefreshing(false);
      } else {
        setIsRefreshing(true);
      }
      setHasErrorWithoutData(false);

      try {
        const { rawJson, episodes: fresh } = await fetchEpisodesForLanguage(lang);
        if (token !== loadTokenRef.current) return;
        await saveCachedEpisodes(lang, rawJson);
        setEpisodes(fresh);
        setIsShowingCachedOffline(false);
        setHasErrorWithoutData(false);
      } catch {
        if (token !== loadTokenRef.current) return;
        if (cached.length > 0) {
          setIsShowingCachedOffline(true);
          setHasErrorWithoutData(false);
        } else {
          setIsShowingCachedOffline(false);
          setHasErrorWithoutData(true);
        }
      } finally {
        if (token === loadTokenRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [refreshDownloadedForLang],
  );

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(Colors.background).catch(() => {});
    initNotifications();

    loadSettings().then((loaded) => {
      setSettings(loaded);
      if (loaded.selectedLang) {
        setRoute({ name: "home" });
        loadCatalogForLang(loaded.selectedLang, false);
        if (loaded.reminderEnabled) {
          syncDailyReminderNotification(loaded).catch(() => {});
        }
      } else {
        setRoute({ name: "language" });
      }
      setReady(true);
    });
  }, [loadCatalogForLang]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (route.name === "player" || route.name === "settings") {
        setRoute({ name: "home" });
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [route.name]);

  const handleSelectInitialLanguage = useCallback(
    (langCode: string) => {
      const next: AppSettings = { ...settings, selectedLang: langCode };
      setSettings(next);
      saveSettings(next).catch(() => {});
      setRoute({ name: "home" });
      loadCatalogForLang(langCode, false);
    },
    [loadCatalogForLang, settings],
  );

  const handleChangeLanguage = useCallback(
    (langCode: string) => {
      const next: AppSettings = { ...settings, selectedLang: langCode };
      setSettings(next);
      saveSettings(next).catch(() => {});
      loadCatalogForLang(langCode, false);
      if (next.reminderEnabled) {
        syncDailyReminderNotification(next).catch(() => {});
      }
    },
    [loadCatalogForLang, settings],
  );

  const handleToggleReminder = useCallback(
    async (enabled: boolean) => {
      const next: AppSettings = { ...settings, reminderEnabled: enabled };
      const { granted } = await syncDailyReminderNotification(next);
      if (enabled && !granted) {
        setPermissionWarning(true);
        const reverted: AppSettings = { ...settings, reminderEnabled: false };
        setSettings(reverted);
        await saveSettings(reverted);
        return;
      }
      setPermissionWarning(false);
      setSettings(next);
      await saveSettings(next);
    },
    [settings],
  );

  const handleSetReminderTime = useCallback(
    async (hour: number, minute: number) => {
      const next: AppSettings = {
        ...settings,
        reminderHour: hour,
        reminderMinute: minute,
      };
      setSettings(next);
      await saveSettings(next);
      if (next.reminderEnabled) {
        await syncDailyReminderNotification(next);
      }
    },
    [settings],
  );

  if (!ready) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (route.name === "language" || !settings.selectedLang) {
    return <LanguageSelectScreen onSelectLanguage={handleSelectInitialLanguage} />;
  }

  if (route.name === "settings") {
    return (
      <SettingsScreen
        settings={settings}
        permissionWarning={permissionWarning}
        onBack={() => setRoute({ name: "home" })}
        onChangeLanguage={handleChangeLanguage}
        onToggleReminder={handleToggleReminder}
        onSetReminderTime={handleSetReminderTime}
      />
    );
  }

  if (route.name === "player") {
    const activeEpisode = episodes.find((e) => e.id === route.episodeId) ?? null;
    return (
      <PlayerScreen
        lang={settings.selectedLang}
        episode={activeEpisode}
        onBack={() => setRoute({ name: "home" })}
      />
    );
  }

  return (
    <HomeScreen
      lang={settings.selectedLang}
      episodes={episodes}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      isShowingCachedOffline={isShowingCachedOffline}
      hasErrorWithoutData={hasErrorWithoutData}
      onRefresh={() => {
        if (settings.selectedLang) {
          loadCatalogForLang(settings.selectedLang, true);
        }
      }}
      onOpenEpisode={(episode) => setRoute({ name: "player", episodeId: episode.id })}
      onOpenSettings={() => setRoute({ name: "settings" })}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AudioProvider>
        <QuietLampRoot />
      </AudioProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
