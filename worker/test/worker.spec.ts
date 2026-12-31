import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { handleRequest, type WorkerEnv } from "../src/index";
import { validateAudioFile, validateLang } from "../src/validation";

describe("QuietLamp Worker API (Workers Static Assets - No Credit Card Required)", () => {
  it("returns service info at / and health status at /health", async () => {
    const rootRes = await SELF.fetch("https://example.com/");
    expect(rootRes.status).toBe(200);
    const rootJson = (await rootRes.json()) as {
      status: string;
      supportedLangs: string[];
      endpoints: { episodes: string };
    };
    expect(rootJson.status).toBe("ok");
    expect(rootJson.supportedLangs).toEqual(["ta", "ml"]);
    expect(rootJson.endpoints.episodes).toBe("/v1/episodes?lang=ta");

    const res = await SELF.fetch("https://example.com/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "ok",
      storage: "assets",
      supportedLangs: ["ta", "ml"],
    });
  });

  it("returns Tamil and Malayalam episode JSON catalogs from bundled seed assets", async () => {
    const taRes = await SELF.fetch("https://example.com/v1/episodes?lang=ta");
    expect(taRes.status).toBe(200);
    expect(taRes.headers.get("content-type")).toContain("application/json");
    const taJson = (await taRes.json()) as Array<{
      id: string;
      title: string;
      mood: string;
      durationSec: number;
      audioPath: string;
      version: number;
    }>;
    expect(taJson).toHaveLength(4);
    expect(taJson.map((e) => e.mood)).toEqual(["cant_sleep", "worry", "exams", "family"]);

    const mlRes = await SELF.fetch("https://example.com/v1/episodes?lang=ml");
    expect(mlRes.status).toBe(200);
    const mlJson = (await mlRes.json()) as Array<{ id: string; mood: string }>;
    expect(mlJson).toHaveLength(4);
    expect(mlJson[0]?.id).toBe("ml-cant-sleep-01");
  });

  it("blocks direct access to raw asset paths when run_worker_first is true", async () => {
    const rawJsonRes = await SELF.fetch("https://example.com/episodes/ta.json");
    expect(rawJsonRes.status).toBe(404);

    const rawAudioRes = await SELF.fetch("https://example.com/audio/ta/sample-cant-sleep-01.wav");
    expect(rawAudioRes.status).toBe(404);
  });

  it("rejects invalid, missing, or unsupported languages", async () => {
    expect((await SELF.fetch("https://example.com/v1/episodes")).status).toBe(400);
    expect((await SELF.fetch("https://example.com/v1/episodes?lang=en")).status).toBe(400);
    expect((await SELF.fetch("https://example.com/v1/episodes?lang=../ta")).status).toBe(400);
    expect((await SELF.fetch("https://example.com/v1/audio/en/test.wav")).status).toBe(400);
  });

  it("rejects path traversal and unsafe filenames", async () => {
    expect(validateAudioFile("..")).toBeNull();
    expect(validateAudioFile("../ml/sample.wav")).toBeNull();
    expect(validateAudioFile("..\\ml\\sample.wav")).toBeNull();
    expect(validateLang("../ta", new Set(["ta", "ml"]))).toBeNull();

    const badPaths = [
      "/v1/audio/ta/..%2Fml%2Fsample-cant-sleep-01.wav",
      "/v1/audio/ta/%2e%2e",
      "/v1/audio/ta/.hidden.wav",
      "/v1/audio/ta/bad%20name.wav",
      "/v1/audio/ta/script.js",
      "/v1/audio/ta/extra/nested.wav",
    ];
    for (const path of badPaths) {
      const res = await SELF.fetch(`https://example.com${path}`);
      expect(res.status, `expected 4xx for ${path}`).toBeGreaterThanOrEqual(400);
      expect(res.status, `expected 4xx for ${path}`).toBeLessThan(500);
    }
  });

  it("streams full audio and supports HTTP Range requests (206 & 416) over Static Assets", async () => {
    const fullRes = await SELF.fetch("https://example.com/v1/audio/ta/sample-cant-sleep-01.wav");
    expect(fullRes.status).toBe(200);
    expect(fullRes.headers.get("accept-ranges")).toBe("bytes");
    expect(fullRes.headers.get("content-type")).toBe("audio/wav");
    const fullBytes = new Uint8Array(await fullRes.arrayBuffer());
    expect(fullBytes.byteLength).toBe(64044);
    expect(String.fromCharCode(...fullBytes.slice(0, 4))).toBe("RIFF");

    const rangeRes = await SELF.fetch("https://example.com/v1/audio/ta/sample-cant-sleep-01.wav", {
      headers: { Range: "bytes=10-109" },
    });
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("content-range")).toBe("bytes 10-109/64044");
    expect(rangeRes.headers.get("content-length")).toBe("100");
    expect(new Uint8Array(await rangeRes.arrayBuffer())).toEqual(fullBytes.slice(10, 110));

    const suffixRes = await SELF.fetch("https://example.com/v1/audio/ta/sample-cant-sleep-01.wav", {
      headers: { Range: "bytes=-64" },
    });
    expect(suffixRes.status).toBe(206);
    expect(suffixRes.headers.get("content-range")).toBe("bytes 63980-64043/64044");
    expect(new Uint8Array(await suffixRes.arrayBuffer())).toEqual(fullBytes.slice(63980));

    const headRes = await SELF.fetch("https://example.com/v1/audio/ta/sample-cant-sleep-01.wav", {
      method: "HEAD",
      headers: { Range: "bytes=0-31" },
    });
    expect(headRes.status).toBe(206);
    expect(headRes.headers.get("content-range")).toBe("bytes 0-31/64044");
    expect(headRes.headers.get("content-length")).toBe("32");

    const badRangeRes = await SELF.fetch(
      "https://example.com/v1/audio/ta/sample-cant-sleep-01.wav",
      { headers: { Range: "bytes=999999-1000000" } },
    );
    expect(badRangeRes.status).toBe(416);
    expect(badRangeRes.headers.get("content-range")).toBe("bytes */64044");
  });

  it("returns 304 Not Modified on matching ETag and 405 on POST", async () => {
    const first = await SELF.fetch("https://example.com/v1/audio/ta/sample-cant-sleep-01.wav");
    const etag = first.headers.get("etag");
    expect(etag).toBeTruthy();
    await first.arrayBuffer();

    const cached = await SELF.fetch("https://example.com/v1/audio/ta/sample-cant-sleep-01.wav", {
      headers: { "If-None-Match": etag! },
    });
    expect(cached.status).toBe(304);

    const postRes = await SELF.fetch("https://example.com/v1/episodes?lang=ta", {
      method: "POST",
    });
    expect(postRes.status).toBe(405);
  });

  it("supports adding a new language via SUPPORTED_LANGS config with zero code changes", async () => {
    const fakeAssets: Fetcher = {
      fetch: async (input: RequestInfo | URL) => {
        const u = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
        if (u.pathname === "/episodes/te.json") {
          return new Response(
            JSON.stringify([
              {
                id: "te-cant-sleep-01",
                title: "Sample Telugu Episode",
                mood: "cant_sleep",
                durationSec: 4,
                audioPath: "/v1/audio/te/sample.wav",
                version: 1,
              },
            ]),
            { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } },
          );
        }
        return new Response("Not Found", { status: 404 });
      },
      connect: (() => {
        throw new Error("not implemented");
      }) as Fetcher["connect"],
    };

    const customEnv: WorkerEnv = {
      ASSETS: fakeAssets,
      SUPPORTED_LANGS: "ta,ml,te",
    };

    const res = await handleRequest(
      new Request("https://example.com/v1/episodes?lang=te"),
      customEnv,
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as Array<{ id: string }>;
    expect(json[0]?.id).toBe("te-cant-sleep-01");
  });
});
