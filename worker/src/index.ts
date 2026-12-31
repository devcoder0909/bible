import { serveAudioFile, serveJsonCatalog, type WorkerEnv } from "./storage";
import { parseSupportedLangs, validateAudioFile, validateLang } from "./validation";

export type { WorkerEnv } from "./storage";

function jsonError(status: number, code: string, message: string): Response {
  return Response.json(
    { error: { code, message } },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

async function handleEpisodes(
  request: Request,
  url: URL,
  env: WorkerEnv,
  supportedLangs: ReadonlySet<string>,
): Promise<Response> {
  const lang = validateLang(url.searchParams.get("lang"), supportedLangs);
  if (!lang) {
    return jsonError(400, "INVALID_LANG", "Invalid or unsupported 'lang' query parameter.");
  }

  const key = `episodes/${lang}.json`;
  const response = await serveJsonCatalog(request, env, key);
  if (!response) {
    return jsonError(404, "CATALOG_NOT_FOUND", "Episode catalog not found for language.");
  }
  return response;
}

async function handleAudio(
  request: Request,
  pathSegments: string[],
  env: WorkerEnv,
  supportedLangs: ReadonlySet<string>,
): Promise<Response> {
  // Expected path: /v1/audio/{lang}/{file} -> ["v1", "audio", "{lang}", "{file}"]
  if (pathSegments.length !== 4) {
    return jsonError(404, "NOT_FOUND", "Audio endpoint requires /v1/audio/{lang}/{file}.");
  }

  const lang = validateLang(pathSegments[2], supportedLangs);
  if (!lang) {
    return jsonError(400, "INVALID_LANG", "Invalid or unsupported language path segment.");
  }

  const file = validateAudioFile(pathSegments[3]);
  if (!file) {
    return jsonError(400, "INVALID_FILE", "Invalid audio filename.");
  }

  const key = `audio/${lang}/${file}`;
  const response = await serveAudioFile(request, env, key, file);
  if (!response) {
    return jsonError(404, "AUDIO_NOT_FOUND", "Audio file not found.");
  }
  return response;
}

export async function handleRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const startMs = Date.now();

  try {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(
        JSON.stringify({
          error: { code: "METHOD_NOT_ALLOWED", message: "Only GET and HEAD are allowed." },
        }),
        {
          status: 405,
          headers: {
            Allow: "GET, HEAD",
            "Content-Type": "application/json; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }

    const supportedLangs = parseSupportedLangs(env.SUPPORTED_LANGS);

    if (url.pathname === "/") {
      const payload = {
        service: "QuietLamp Audio API",
        status: "ok",
        storage: env.AUDIO_BUCKET ? "r2" : "assets",
        supportedLangs: Array.from(supportedLangs),
        endpoints: {
          health: "/health",
          episodes: "/v1/episodes?lang=ta",
          audio: "/v1/audio/{lang}/{file}",
        },
      };
      return Response.json(payload, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    if (url.pathname === "/health") {
      return Response.json(
        {
          status: "ok",
          storage: env.AUDIO_BUCKET ? "r2" : "assets",
          supportedLangs: Array.from(supportedLangs),
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }

    let response: Response;
    if (url.pathname === "/v1/episodes") {
      response = await handleEpisodes(request, url, env, supportedLangs);
    } else if (url.pathname.startsWith("/v1/audio/")) {
      const segments = url.pathname.split("/").filter((s) => s.length > 0);
      response = await handleAudio(request, segments, env, supportedLangs);
    } else {
      response = jsonError(404, "NOT_FOUND", "Route not found.");
    }

    console.log(
      JSON.stringify({
        message: "request",
        method: request.method,
        path: url.pathname,
        status: response.status,
        durationMs: Date.now() - startMs,
      }),
    );
    return response;
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "unhandled error",
        method: request.method,
        path: url.pathname,
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    return jsonError(500, "INTERNAL_ERROR", "Internal server error.");
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    return handleRequest(request, env);
  },
} satisfies ExportedHandler<Env>;
