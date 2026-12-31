import { MOOD_ORDER, type Episode, type MoodKey } from "../types/episode";

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,80}$/;
const SAFE_AUDIO_PATH_REGEX =
  /^\/v1\/audio\/[a-z]{2,3}(?:-[a-z]{2,4})?\/[a-z0-9][a-z0-9._-]{0,119}\.(mp3|m4a|aac|ogg|opus|wav)$/;

function isValidMood(value: unknown): value is MoodKey {
  return typeof value === "string" && (MOOD_ORDER as readonly string[]).includes(value);
}

export function parseEpisodesJson(rawJson: string): Episode[] {
  const parsed: unknown = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error("Episodes payload must be a JSON array");
  }

  const episodes: Episode[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;

    const id = typeof record.id === "string" ? record.id.trim() : "";
    const title = typeof record.title === "string" ? record.title.trim() : "";
    const mood = record.mood;
    const durationSec = record.durationSec;
    const audioPath = typeof record.audioPath === "string" ? record.audioPath.trim() : "";
    const version = record.version;

    if (!SAFE_ID_REGEX.test(id)) continue;
    if (!title) continue;
    if (!isValidMood(mood)) continue;
    if (typeof durationSec !== "number" || !Number.isFinite(durationSec) || durationSec < 0) {
      continue;
    }
    if (!SAFE_AUDIO_PATH_REGEX.test(audioPath)) continue;
    if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
      continue;
    }

    episodes.push({
      id,
      title,
      mood,
      durationSec: Math.floor(durationSec),
      audioPath,
      version,
    });
  }

  return episodes;
}
