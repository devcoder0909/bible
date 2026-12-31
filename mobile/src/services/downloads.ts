import { Platform } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import type { Episode } from "../types/episode";
import { buildAudioUrl } from "./api";

const LANG_REGEX = /^[a-z]{2,3}(?:-[a-z]{2,4})?$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,80}$/;
const ALLOWED_EXTS = new Set(["mp3", "m4a", "aac", "ogg", "opus", "wav"]);

function safeLang(lang: string): string {
  const normalized = lang.trim().toLowerCase();
  if (!LANG_REGEX.test(normalized)) {
    throw new Error("Invalid language code");
  }
  return normalized;
}

function safeEpisodeId(id: string): string {
  if (!ID_REGEX.test(id)) {
    throw new Error("Invalid episode id");
  }
  return id;
}

function safeExtension(audioPath: string): string {
  const ext = audioPath.split(".").pop()?.toLowerCase() ?? "";
  return ALLOWED_EXTS.has(ext) ? `.${ext}` : ".audio";
}

function langDirectory(lang: string): Directory {
  const dir = new Directory(Paths.document, "offline_audio", safeLang(lang));
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function targetFileName(episode: Episode): string {
  const id = safeEpisodeId(episode.id);
  const ext = safeExtension(episode.audioPath);
  return `${id}_v${episode.version}${ext}`;
}

export function getDownloadedAudioUri(lang: string, episode: Episode): string | null {
  if (Platform.OS === "web") return null;
  try {
    const file = new File(langDirectory(lang), targetFileName(episode));
    if (file.exists) {
      const info = file.info();
      if ((info.size ?? 0) > 0) {
        return file.uri;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function listDownloadedEpisodeIds(lang: string): Set<string> {
  if (Platform.OS === "web") return new Set();
  try {
    const dir = langDirectory(lang);
    const entries = dir.list();
    const ids = new Set<string>();
    for (const entry of entries) {
      if (entry instanceof File && !entry.name.endsWith(".part")) {
        const idx = entry.name.lastIndexOf("_v");
        if (idx > 0) {
          ids.add(entry.name.substring(0, idx));
        }
      }
    }
    return ids;
  } catch {
    return new Set();
  }
}

export async function downloadEpisodeAudio(
  lang: string,
  episode: Episode,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
): Promise<string> {
  if (Platform.OS === "web") {
    throw new Error("Offline file downloads are only available on mobile devices");
  }

  const dir = langDirectory(lang);
  const target = new File(dir, targetFileName(episode));
  if (target.exists && (target.info().size ?? 0) > 0) {
    onProgress(100);
    return target.uri;
  }

  const temp = new File(dir, `${target.name}.part`);
  if (temp.exists) {
    temp.delete();
  }

  const url = buildAudioUrl(episode.audioPath);
  await File.downloadFileAsync(url, temp, {
    idempotent: true,
    signal,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) {
        const pct = Math.max(0, Math.min(100, Math.round((bytesWritten * 100) / totalBytes)));
        onProgress(pct);
      }
    },
  });

  if (target.exists) {
    target.delete();
  }
  temp.moveSync(target);

  // Clean up older versions of the same episode
  const prefix = `${safeEpisodeId(episode.id)}_v`;
  for (const entry of dir.list()) {
    if (entry instanceof File && entry.name.startsWith(prefix) && entry.name !== target.name) {
      entry.delete();
    }
  }

  onProgress(100);
  return target.uri;
}

export function deleteEpisodeAudio(lang: string, episode: Episode): void {
  if (Platform.OS === "web") return;
  try {
    const dir = langDirectory(lang);
    const prefix = `${safeEpisodeId(episode.id)}_v`;
    for (const entry of dir.list()) {
      if (entry instanceof File && entry.name.startsWith(prefix)) {
        entry.delete();
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}
