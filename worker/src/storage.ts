import { audioContentTypeForFile, parseSingleByteRange } from "./validation";

export interface WorkerEnv {
  ASSETS?: Fetcher;
  AUDIO_BUCKET?: R2Bucket;
  SUPPORTED_LANGS?: string;
}

export interface StoredFileMeta {
  size: number;
  etag: string;
  contentType: string;
}

function matchesEtag(ifNoneMatch: string | null, httpEtag: string): boolean {
  if (!ifNoneMatch || !httpEtag) {
    return false;
  }
  const trimmed = ifNoneMatch.trim();
  if (trimmed === "*") {
    return true;
  }
  return trimmed
    .split(",")
    .map((tag) => tag.trim())
    .some((tag) => tag === httpEtag || tag === `W/${httpEtag}`);
}

export function sliceByteStream(
  body: ReadableStream<Uint8Array>,
  offset: number,
  length: number,
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  let skipped = 0;
  let remaining = length;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (remaining <= 0) {
        controller.close();
        await reader.cancel();
        return;
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        if (!value || value.byteLength === 0) {
          continue;
        }

        let startInChunk = 0;
        if (skipped < offset) {
          const neededToSkip = offset - skipped;
          if (value.byteLength <= neededToSkip) {
            skipped += value.byteLength;
            continue;
          }
          startInChunk = neededToSkip;
          skipped = offset;
        }

        const available = value.byteLength - startInChunk;
        const take = Math.min(available, remaining);
        const slice =
          startInChunk === 0 && take === value.byteLength
            ? value
            : value.subarray(startInChunk, startInChunk + take);

        controller.enqueue(slice);
        remaining -= take;

        if (remaining <= 0) {
          controller.close();
          await reader.cancel();
        }
        return;
      }
    },
    async cancel(reason) {
      await reader.cancel(reason);
    },
  });
}

function parsePositiveIntHeader(value: string | null): number | null {
  if (!value) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function assetRequest(key: string, method: "GET" | "HEAD"): Request {
  const cleanKey = key.replace(/^\/+/, "");
  return new Request(`https://assets.local/${cleanKey}`, { method });
}

export async function serveJsonCatalog(
  request: Request,
  env: WorkerEnv,
  key: string,
): Promise<Response | null> {
  if (env.AUDIO_BUCKET) {
    return serveCatalogFromR2(request, env.AUDIO_BUCKET, key);
  }
  if (env.ASSETS) {
    return serveCatalogFromAssets(request, env.ASSETS, key);
  }
  throw new Error("No storage binding configured (expected ASSETS or AUDIO_BUCKET).");
}

async function serveCatalogFromR2(
  request: Request,
  bucket: R2Bucket,
  key: string,
): Promise<Response | null> {
  const headers = new Headers();
  if (request.method === "HEAD") {
    const head = await bucket.head(key);
    if (!head) {
      return null;
    }
    head.writeHttpMetadata(headers);
    headers.set("Content-Type", "application/json; charset=utf-8");
    headers.set("ETag", head.httpEtag);
    headers.set("Cache-Control", "public, max-age=300");
    headers.set("X-Content-Type-Options", "nosniff");
    if (matchesEtag(request.headers.get("If-None-Match"), head.httpEtag)) {
      return new Response(null, { status: 304, headers });
    }
    headers.set("Content-Length", String(head.size));
    return new Response(null, { status: 200, headers });
  }

  const object = await bucket.get(key);
  if (!object) {
    return null;
  }
  object.writeHttpMetadata(headers);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("ETag", object.httpEtag);
  headers.set("Cache-Control", "public, max-age=300");
  headers.set("X-Content-Type-Options", "nosniff");
  if (matchesEtag(request.headers.get("If-None-Match"), object.httpEtag)) {
    await object.body.cancel();
    return new Response(null, { status: 304, headers });
  }
  headers.set("Content-Length", String(object.size));
  return new Response(object.body, { status: 200, headers });
}

async function serveCatalogFromAssets(
  request: Request,
  assets: Fetcher,
  key: string,
): Promise<Response | null> {
  const res = await assets.fetch(assetRequest(key, request.method === "HEAD" ? "HEAD" : "GET"));
  if (res.status === 404 || !res.ok) {
    await res.body?.cancel();
    return null;
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=300");
  headers.set("X-Content-Type-Options", "nosniff");

  const etag = res.headers.get("ETag");
  if (etag) {
    headers.set("ETag", etag);
    if (matchesEtag(request.headers.get("If-None-Match"), etag)) {
      await res.body?.cancel();
      return new Response(null, { status: 304, headers });
    }
  }

  const contentLength = res.headers.get("Content-Length");
  if (contentLength) {
    headers.set("Content-Length", contentLength);
  }

  if (request.method === "HEAD") {
    await res.body?.cancel();
    return new Response(null, { status: 200, headers });
  }

  return new Response(res.body, { status: 200, headers });
}

export async function serveAudioFile(
  request: Request,
  env: WorkerEnv,
  key: string,
  fileName: string,
): Promise<Response | null> {
  if (env.AUDIO_BUCKET) {
    return serveAudioFromR2(request, env.AUDIO_BUCKET, key, fileName);
  }
  if (env.ASSETS) {
    return serveAudioFromAssets(request, env.ASSETS, key, fileName);
  }
  throw new Error("No storage binding configured (expected ASSETS or AUDIO_BUCKET).");
}

async function serveAudioFromR2(
  request: Request,
  bucket: R2Bucket,
  key: string,
  fileName: string,
): Promise<Response | null> {
  const head = await bucket.head(key);
  if (!head) {
    return null;
  }

  const headers = new Headers();
  head.writeHttpMetadata(headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", audioContentTypeForFile(fileName));
  }
  headers.set("ETag", head.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=86400");
  headers.set("X-Content-Type-Options", "nosniff");

  if (matchesEtag(request.headers.get("If-None-Match"), head.httpEtag)) {
    return new Response(null, { status: 304, headers });
  }

  const parsedRange = parseSingleByteRange(request.headers.get("Range"), head.size);
  if (parsedRange.kind === "unsatisfiable") {
    return new Response(null, {
      status: 416,
      headers: {
        "Content-Range": `bytes */${head.size}`,
        "Accept-Ranges": "bytes",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (parsedRange.kind === "single") {
    headers.set("Content-Range", `bytes ${parsedRange.offset}-${parsedRange.end}/${head.size}`);
    headers.set("Content-Length", String(parsedRange.length));

    if (request.method === "HEAD") {
      return new Response(null, { status: 206, headers });
    }

    const partial = await bucket.get(key, {
      range: { offset: parsedRange.offset, length: parsedRange.length },
    });
    if (!partial) {
      return null;
    }
    return new Response(partial.body, { status: 206, headers });
  }

  headers.set("Content-Length", String(head.size));
  if (request.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  const full = await bucket.get(key);
  if (!full) {
    return null;
  }
  return new Response(full.body, { status: 200, headers });
}

async function serveAudioFromAssets(
  request: Request,
  assets: Fetcher,
  key: string,
  fileName: string,
): Promise<Response | null> {
  const isHead = request.method === "HEAD";
  const rangeHeader = request.headers.get("Range");

  // Always check HEAD first for ETag / Content-Length, falling back to GET only if Content-Length is omitted.
  const probe = await assets.fetch(assetRequest(key, isHead && !rangeHeader ? "HEAD" : "GET"));
  if (probe.status === 404 || !probe.ok) {
    await probe.body?.cancel();
    return null;
  }

  const contentType = probe.headers.get("Content-Type") || audioContentTypeForFile(fileName);
  const etag = probe.headers.get("ETag") || `"${key}"`;
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("ETag", etag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=86400");
  headers.set("X-Content-Type-Options", "nosniff");

  if (matchesEtag(request.headers.get("If-None-Match"), etag)) {
    await probe.body?.cancel();
    return new Response(null, { status: 304, headers });
  }

  const headerSize = !probe.headers.has("Content-Encoding")
    ? parsePositiveIntHeader(probe.headers.get("Content-Length"))
    : null;

  if (headerSize !== null && probe.body !== null) {
    const parsedRange = parseSingleByteRange(rangeHeader, headerSize);
    if (parsedRange.kind === "unsatisfiable") {
      await probe.body.cancel();
      return new Response(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${headerSize}`,
          "Accept-Ranges": "bytes",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    if (parsedRange.kind === "single") {
      headers.set("Content-Range", `bytes ${parsedRange.offset}-${parsedRange.end}/${headerSize}`);
      headers.set("Content-Length", String(parsedRange.length));
      if (isHead) {
        await probe.body.cancel();
        return new Response(null, { status: 206, headers });
      }
      const sliced = sliceByteStream(probe.body, parsedRange.offset, parsedRange.length);
      return new Response(sliced, { status: 206, headers });
    }

    headers.set("Content-Length", String(headerSize));
    if (isHead) {
      await probe.body.cancel();
      return new Response(null, { status: 200, headers });
    }
    return new Response(probe.body, { status: 200, headers });
  }

  // Fallback when upstream asset response omits Content-Length (e.g. test harness without size header).
  const fullBytes = await probe.arrayBuffer();
  const totalSize = fullBytes.byteLength;
  const parsedRange = parseSingleByteRange(rangeHeader, totalSize);

  if (parsedRange.kind === "unsatisfiable") {
    return new Response(null, {
      status: 416,
      headers: {
        "Content-Range": `bytes */${totalSize}`,
        "Accept-Ranges": "bytes",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (parsedRange.kind === "single") {
    headers.set("Content-Range", `bytes ${parsedRange.offset}-${parsedRange.end}/${totalSize}`);
    headers.set("Content-Length", String(parsedRange.length));
    if (isHead) {
      return new Response(null, { status: 206, headers });
    }
    const chunk = fullBytes.slice(parsedRange.offset, parsedRange.end + 1);
    return new Response(chunk, { status: 206, headers });
  }

  headers.set("Content-Length", String(totalSize));
  if (isHead) {
    return new Response(null, { status: 200, headers });
  }
  return new Response(fullBytes, { status: 200, headers });
}
