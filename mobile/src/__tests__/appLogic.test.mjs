import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parseEpisodesJson } = require("../../.test-dist/services/episodeParser.js");
const { formatClockSeconds, formatReminderTime } = require("../../.test-dist/utils/formatters.js");
const { SUPPORTED_LANGUAGES, translate } = require("../../.test-dist/i18n/locales.js");

describe("Episode JSON parser", () => {
  it("parses valid Tamil and Malayalam episodes and filters unsafe paths", () => {
    const payload = JSON.stringify([
      {
        id: "ta-cant-sleep-01",
        title: "மாதிரி இரவு அமைதி கதை 1",
        mood: "cant_sleep",
        durationSec: 4,
        audioPath: "/v1/audio/ta/sample-cant-sleep-01.wav",
        version: 1,
      },
      {
        id: "bad-path",
        title: "Traversal",
        mood: "worry",
        durationSec: 10,
        audioPath: "/v1/audio/ta/../ml/secret.wav",
        version: 1,
      },
      {
        id: "bad-mood",
        title: "Unknown mood",
        mood: "invalid",
        durationSec: 10,
        audioPath: "/v1/audio/ta/ok.wav",
        version: 1,
      },
    ]);

    const result = parseEpisodesJson(payload);
    assert.equal(result.length, 1);
    assert.equal(result[0]?.id, "ta-cant-sleep-01");
  });

  it("throws when payload is not an array", () => {
    assert.throws(() => parseEpisodesJson('{"error":"bad"}'));
  });
});

describe("Formatters", () => {
  it("formats clock seconds cleanly", () => {
    assert.equal(formatClockSeconds(-5), "00:00");
    assert.equal(formatClockSeconds(65), "01:05");
    assert.equal(formatClockSeconds(3661), "1:01:01");
  });

  it("formats reminder times in 12h clock", () => {
    assert.equal(formatReminderTime(21, 0), "9:00 PM");
    assert.equal(formatReminderTime(0, 5), "12:05 AM");
  });
});

describe("Localization & zero-code-change registry", () => {
  it("matches all string keys across en, ta, and ml and formats parameters", () => {
    const readKeys = (name) =>
      Object.keys(
        JSON.parse(readFileSync(join("src", "i18n", "strings", `${name}.json`), "utf8")),
      ).sort();

    const enKeys = readKeys("en");
    const taKeys = readKeys("ta");
    const mlKeys = readKeys("ml");

    assert.deepEqual(taKeys, enKeys);
    assert.deepEqual(mlKeys, enKeys);
    assert.equal(enKeys.length, 58);

    assert.deepEqual(
      SUPPORTED_LANGUAGES.map((l) => l.code),
      ["ta", "ml"],
    );
    assert.equal(translate("ta", "sleepTimerMinutes", { min: 10 }), "10 நிமிடம்");
    assert.equal(translate("ml", "sleepTimerMinutes", { min: 10 }), "10 മിനിറ്റ്");
  });
});
