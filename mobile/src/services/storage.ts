import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_SETTINGS, type AppSettings, type Episode } from "../types/episode";
import { parseEpisodesJson } from "./episodeParser";

const SETTINGS_KEY = "@quietlamp/settings_v1";
const LANG_REGEX = /^[a-z]{2,3}(?:-[a-z]{2,4})?$/;

function episodesCacheKey(lang: string): string {
  const safe = lang.trim().toLowerCase();
  if (!LANG_REGEX.test(safe)) {
    throw new Error("Invalid language code");
  }
  return `@quietlamp/episodes_${safe}`;
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      selectedLang: typeof parsed.selectedLang === "string" ? parsed.selectedLang : null,
      reminderEnabled: Boolean(parsed.reminderEnabled),
      reminderHour:
        typeof parsed.reminderHour === "number"
          ? Math.max(0, Math.min(23, Math.floor(parsed.reminderHour)))
          : DEFAULT_SETTINGS.reminderHour,
      reminderMinute:
        typeof parsed.reminderMinute === "number"
          ? Math.max(0, Math.min(59, Math.floor(parsed.reminderMinute)))
          : DEFAULT_SETTINGS.reminderMinute,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadCachedEpisodes(lang: string): Promise<Episode[]> {
  try {
    const raw = await AsyncStorage.getItem(episodesCacheKey(lang));
    if (!raw) return [];
    return parseEpisodesJson(raw);
  } catch {
    return [];
  }
}

export async function saveCachedEpisodes(lang: string, rawJson: string): Promise<void> {
  await AsyncStorage.setItem(episodesCacheKey(lang), rawJson);
}
