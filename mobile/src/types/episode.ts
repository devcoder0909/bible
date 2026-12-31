export type MoodKey = "cant_sleep" | "worry" | "exams" | "family";

export const MOOD_ORDER: readonly MoodKey[] = [
  "cant_sleep",
  "worry",
  "exams",
  "family",
];

export interface Episode {
  id: string;
  title: string;
  mood: MoodKey;
  durationSec: number;
  audioPath: string;
  version: number;
}

export interface LanguageOption {
  code: string;
  nativeLabel: string;
}

export interface AppSettings {
  selectedLang: string | null;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  selectedLang: null,
  reminderEnabled: false,
  reminderHour: 21,
  reminderMinute: 0,
};
