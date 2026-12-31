const LANG_TAG_REGEX = /^[a-z]{2,3}(?:-[a-z]{2,4})?$/;
const AUDIO_FILE_REGEX = /^[a-z0-9][a-z0-9._-]{0,119}\.(mp3|m4a|aac|ogg|opus|wav)$/;

const CONTENT_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  opus: "audio/opus",
  wav: "audio/wav",
};

export type ParsedRange =
  | { kind: "none" }
  | { kind: "single"; offset: number; length: number; end: number }
  | { kind: "unsatisfiable" };

/**
 * Parses comma-separated language codes from Wrangler env vars.
 */
export function parseSupportedLangs(raw: string | undefined): Set<string> {
  const langs = new Set<string>();
  if (!raw) {
    return langs;
  }
  for (const part of raw.split(",")) {
    const normalized = part.trim().toLowerCase();
    if (LANG_TAG_REGEX.test(normalized)) {
      langs.add(normalized);
    }
  }
  return langs;
}

/**
 * Validates that a language code is structurally safe and configured in SUPPORTED_LANGS.
 */
export function validateLang(
  rawLang: string | null | undefined,
  supportedLangs: ReadonlySet<string>,
): string | null {
  if (!rawLang) {
    return null;
  }
  const normalized = rawLang.trim().toLowerCase();
  if (!LANG_TAG_REGEX.test(normalized)) {
    return null;
  }
  if (!supportedLangs.has(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Decodes and validates a single audio filename segment, rejecting traversal and unsafe characters.
 */
export function validateAudioFile(rawSegment: string | undefined): string | null {
  if (!rawSegment) {
    return null;
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawSegment);
  } catch {
    return null;
  }
  if (
    decoded.includes("/") ||
    decoded.includes("\\") ||
    decoded.includes("..") ||
    decoded.includes("\0")
  ) {
    return null;
  }
  const normalized = decoded.trim().toLowerCase();
  if (!AUDIO_FILE_REGEX.test(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Resolves an audio MIME type from its validated filename extension.
 */
export function audioContentTypeForFile(file: string): string {
  const dot = file.lastIndexOf(".");
  if (dot === -1) {
    return "application/octet-stream";
  }
  const ext = file.slice(dot + 1).toLowerCase();
  return CONTENT_TYPES[ext] ?? "application/octet-stream";
}

/**
 * Parses an HTTP Range header (RFC 9110 single byte-range) against a known object size.
 * Multi-range requests fall back to "none" (full 200 response), matching standard media clients.
 */
export function parseSingleByteRange(
  rangeHeader: string | null,
  totalSize: number,
): ParsedRange {
  if (!rangeHeader) {
    return { kind: "none" };
  }
  const trimmed = rangeHeader.trim();
  if (!trimmed.toLowerCase().startsWith("bytes=")) {
    return { kind: "none" };
  }

  const spec = trimmed.slice(6).trim();
  if (!spec || spec.includes(",")) {
    return { kind: "none" };
  }

  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) {
    return { kind: "unsatisfiable" };
  }

  const [, startStr, endStr] = match;
  if (!startStr && !endStr) {
    return { kind: "unsatisfiable" };
  }
  if (totalSize <= 0) {
    return { kind: "unsatisfiable" };
  }

  if (!startStr) {
    const suffixLength = Number.parseInt(endStr, 10);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
      return { kind: "unsatisfiable" };
    }
    const length = Math.min(suffixLength, totalSize);
    const offset = totalSize - length;
    return { kind: "single", offset, length, end: totalSize - 1 };
  }

  const start = Number.parseInt(startStr, 10);
  if (!Number.isSafeInteger(start) || start < 0 || start >= totalSize) {
    return { kind: "unsatisfiable" };
  }

  const end = endStr
    ? Math.min(Number.parseInt(endStr, 10), totalSize - 1)
    : totalSize - 1;

  if (!Number.isSafeInteger(end) || end < start) {
    return { kind: "unsatisfiable" };
  }

  return {
    kind: "single",
    offset: start,
    length: end - start + 1,
    end,
  };
}
