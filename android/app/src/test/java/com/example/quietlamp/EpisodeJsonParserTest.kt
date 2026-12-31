package com.example.quietlamp.data.remote

import com.example.quietlamp.data.model.Mood
import org.json.JSONException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class EpisodeJsonParserTest {

    @Test
    fun parsesValidTamilAndMalayalamCatalog() {
        val raw = """
            [
              {
                "id": "ta-cant-sleep-01",
                "title": "மாதிரி இரவு அமைதி கதை 1",
                "mood": "cant_sleep",
                "durationSec": 4,
                "audioPath": "/v1/audio/ta/sample-cant-sleep-01.wav",
                "version": 1
              },
              {
                "id": "ml-exams-01",
                "title": "മാതൃക പരീക്ഷാ പ്രാർത്ഥന 1",
                "mood": "exams",
                "durationSec": 120,
                "audioPath": "/v1/audio/ml/sample-exams-01.wav",
                "version": 2
              }
            ]
        """.trimIndent()

        val episodes = EpisodeJsonParser.parse(raw)
        assertEquals(2, episodes.size)
        assertEquals(Mood.CANT_SLEEP, episodes[0].mood)
        assertEquals(Mood.EXAMS, episodes[1].mood)
        assertEquals(2, episodes[1].version)
    }

    @Test
    fun filtersOutMalformedOrUnsafeEntries() {
        val raw = """
            [
              {
                "id": "bad/../id",
                "title": "Traversal ID",
                "mood": "worry",
                "durationSec": 10,
                "audioPath": "/v1/audio/ta/ok.wav",
                "version": 1
              },
              {
                "id": "bad-audio-path",
                "title": "Traversal Path",
                "mood": "worry",
                "durationSec": 10,
                "audioPath": "/v1/audio/ta/../ml/secret.wav",
                "version": 1
              },
              {
                "id": "bad-mood",
                "title": "Unknown Mood",
                "mood": "unknown",
                "durationSec": 10,
                "audioPath": "/v1/audio/ta/ok.wav",
                "version": 1
              },
              {
                "id": "ta-family-01",
                "title": "Valid Entry",
                "mood": "family",
                "durationSec": 30,
                "audioPath": "/v1/audio/ta/sample-family-01.wav",
                "version": 1
              }
            ]
        """.trimIndent()

        val episodes = EpisodeJsonParser.parse(raw)
        assertEquals(1, episodes.size)
        assertEquals("ta-family-01", episodes[0].id)
    }

    @Test
    fun parsesEmptyArrayCleanly() {
        val episodes = EpisodeJsonParser.parse("[]")
        assertTrue(episodes.isEmpty())
    }

    @Test(expected = JSONException::class)
    fun throwsOnNonArrayPayload() {
        EpisodeJsonParser.parse("""{"error": "invalid"}""")
    }
}
