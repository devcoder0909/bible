import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function createPng(size, drawPixel) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = drawPixel(x, y, size);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function drawMoonPixel(x, y, size, transparentBg) {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rOuter = size * 0.28;
  const dx1 = x - cx;
  const dy1 = y - cy;
  const inOuter = dx1 * dx1 + dy1 * dy1 <= rOuter * rOuter;

  const dx2 = x - (cx + size * 0.11);
  const dy2 = y - (cy - size * 0.04);
  const rCut = size * 0.22;
  const inCut = dx2 * dx2 + dy2 * dy2 <= rCut * rCut;

  if (inOuter && !inCut) {
    return [0xf2, 0xc5, 0x72, 255]; // Lantern Amber moon
  }
  const rHalo = size * 0.37;
  if (!transparentBg && dx1 * dx1 + dy1 * dy1 <= rHalo * rHalo) {
    return [0x14, 0x19, 0x23, 255]; // Night surface halo
  }
  return transparentBg ? [0, 0, 0, 0] : [0x0b, 0x0e, 0x14, 255];
}

mkdirSync("assets", { recursive: true });
writeFileSync(join("assets", "icon.png"), createPng(512, (x, y, s) => drawMoonPixel(x, y, s, false)));
writeFileSync(
  join("assets", "android-icon-foreground.png"),
  createPng(512, (x, y, s) => drawMoonPixel(x, y, s, true)),
);
writeFileSync(
  join("assets", "android-icon-background.png"),
  createPng(512, () => [0x0b, 0x0e, 0x14, 255]),
);
writeFileSync(
  join("assets", "favicon.png"),
  createPng(64, (x, y, s) => drawMoonPixel(x, y, s, false)),
);
console.log("Generated Expo PNG icons in mobile/assets/");
