import { writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Writes a tiny valid 4-second 8 kHz mono 16-bit PCM WAV placeholder file
 * with a gentle fade-in/fade-out tone so ExoPlayer and Range tests have real audio.
 */
function createWavBuffer(freqHz, durationSec = 4, sampleRate = 8000) {
  const numSamples = durationSec * sampleRate;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t / 0.4) * Math.min(1, (durationSec - t) / 0.4);
    const sample = Math.sin(2 * Math.PI * freqHz * t) * 0.15 * envelope;
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buffer;
}

const targets = [
  ["ta", "sample-cant-sleep-01.wav", 220.0],
  ["ta", "sample-worry-01.wav", 246.94],
  ["ta", "sample-exams-01.wav", 261.63],
  ["ta", "sample-family-01.wav", 293.66],
  ["ml", "sample-cant-sleep-01.wav", 220.0],
  ["ml", "sample-worry-01.wav", 246.94],
  ["ml", "sample-exams-01.wav", 261.63],
  ["ml", "sample-family-01.wav", 293.66],
];

for (const [lang, file, hz] of targets) {
  const outPath = join("seed", "audio", lang, file);
  const data = createWavBuffer(hz);
  writeFileSync(outPath, data);
  console.log(`Generated ${outPath} (${data.length} bytes)`);
}
