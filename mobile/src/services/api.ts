import { parseEpisodesJson } from "./episodeParser";
import type { Episode } from "../types/episode";

const DEFAULT_API_BASE_URL = "https://bible.tushar-ikontel.workers.dev";

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, "");
}

export function buildAudioUrl(audioPath: string): string {
  const cleanPath = audioPath.startsWith("/") ? audioPath : `/${audioPath}`;
  return `${getApiBaseUrl()}${cleanPath}`;
}

export async function fetchEpisodesForLanguage(lang: string): Promise<{
  rawJson: string;
  episodes: Episode[];
}> {
  const normalizedLang = encodeURIComponent(lang.trim().toLowerCase());
  const url = `${getApiBaseUrl()}/v1/episodes?lang=${normalizedLang}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching episodes`);
    }
    const rawJson = await response.text();
    const episodes = parseEpisodesJson(rawJson);
    return { rawJson, episodes };
  } finally {
    clearTimeout(timer);
  }
}
