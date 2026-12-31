import { describe, expect, it } from "vitest";
import { sliceByteStream } from "../src/storage";
import { parseSingleByteRange } from "../src/validation";

describe("Range parsing and streaming", () => {
  it("parses open-ended, bounded, suffix, and clamped ranges", () => {
    expect(parseSingleByteRange(null, 1000)).toEqual({ kind: "none" });
    expect(parseSingleByteRange("bytes=0-1, 4-5", 1000)).toEqual({ kind: "none" });
    expect(parseSingleByteRange("bytes=0-0", 1000)).toEqual({
      kind: "single",
      offset: 0,
      length: 1,
      end: 0,
    });
    expect(parseSingleByteRange("bytes=900-", 1000)).toEqual({
      kind: "single",
      offset: 900,
      length: 100,
      end: 999,
    });
    expect(parseSingleByteRange("bytes=950-5000", 1000)).toEqual({
      kind: "single",
      offset: 950,
      length: 50,
      end: 999,
    });
    expect(parseSingleByteRange("bytes=-250", 1000)).toEqual({
      kind: "single",
      offset: 750,
      length: 250,
      end: 999,
    });
  });

  it("returns unsatisfiable for inverted, malformed, or out-of-bounds ranges", () => {
    expect(parseSingleByteRange("bytes=500-100", 1000)).toEqual({ kind: "unsatisfiable" });
    expect(parseSingleByteRange("bytes=1000-", 1000)).toEqual({ kind: "unsatisfiable" });
    expect(parseSingleByteRange("bytes=abc-def", 1000)).toEqual({ kind: "unsatisfiable" });
    expect(parseSingleByteRange("bytes=-0", 1000)).toEqual({ kind: "unsatisfiable" });
    expect(parseSingleByteRange("bytes=0-10", 0)).toEqual({ kind: "unsatisfiable" });
  });

  it("slices multi-chunk ReadableStream accurately without buffering the whole payload", async () => {
    const chunks = [
      new Uint8Array([0, 1, 2, 3]),
      new Uint8Array([4, 5, 6, 7, 8]),
      new Uint8Array([9, 10, 11]),
    ];
    let index = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (index < chunks.length) {
          controller.enqueue(chunks[index++]);
        } else {
          controller.close();
        }
      },
    });

    const sliced = sliceByteStream(stream, 3, 6);
    const out = new Uint8Array(await new Response(sliced).arrayBuffer());
    expect(Array.from(out)).toEqual([3, 4, 5, 6, 7, 8]);
  });
});
