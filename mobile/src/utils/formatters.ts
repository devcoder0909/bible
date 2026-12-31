import { translate } from "../i18n/locales";

export function formatClockSeconds(rawSeconds: number): string {
  const safe = Math.max(0, Math.floor(rawSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatEpisodeDuration(lang: string | null, durationSec: number): string {
  const safe = Math.max(0, Math.floor(durationSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins > 0) {
    return translate(lang, "durationMinSec", { min: mins, sec: secs });
  }
  return translate(lang, "durationSecOnly", { sec: secs });
}

export function formatReminderTime(hour: number, minute: number): string {
  const safeHour = Math.max(0, Math.min(23, Math.floor(hour)));
  const safeMinute = Math.max(0, Math.min(59, Math.floor(minute)));
  const period = safeHour >= 12 ? "PM" : "AM";
  const displayHour = safeHour % 12 === 0 ? 12 : safeHour % 12;
  return `${displayHour}:${String(safeMinute).padStart(2, "0")} ${period}`;
}
