import en from "./strings/en.json";
import ta from "./strings/ta.json";
import ml from "./strings/ml.json";
import type { LanguageOption, MoodKey } from "../types/episode";

export type StringKey = keyof typeof en;
type StringMap = Record<StringKey, string>;

// Adding a language later: create src/i18n/strings/<code>.json and add one entry below.
export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: "ta", nativeLabel: "தமிழ்" },
  { code: "ml", nativeLabel: "മലയാളം" },
];

const STRING_RESOURCES: Record<string, StringMap> = {
  en,
  ta,
  ml,
};

export const MOOD_STRING_KEYS: Record<MoodKey, StringKey> = {
  cant_sleep: "moodCantSleep",
  worry: "moodWorry",
  exams: "moodExams",
  family: "moodFamily",
};

export function labelForLanguage(code: string | null | undefined): string {
  if (!code) return "";
  const found = SUPPORTED_LANGUAGES.find(
    (item) => item.code.toLowerCase() === code.trim().toLowerCase(),
  );
  return found ? found.nativeLabel : code;
}

export function translate(
  lang: string | null | undefined,
  key: StringKey,
  params?: Record<string, string | number>,
): string {
  const normalized = lang?.trim().toLowerCase() ?? "en";
  const dict = STRING_RESOURCES[normalized] ?? STRING_RESOURCES.en;
  let value = dict[key] ?? STRING_RESOURCES.en[key];
  if (params) {
    for (const [paramKey, paramVal] of Object.entries(params)) {
      value = value.replaceAll(`{${paramKey}}`, String(paramVal));
    }
  }
  return value;
}
