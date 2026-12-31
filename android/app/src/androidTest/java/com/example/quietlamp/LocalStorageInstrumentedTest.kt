package com.example.quietlamp

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.quietlamp.data.local.DownloadFileStore
import com.example.quietlamp.data.local.EpisodeCacheStore
import com.example.quietlamp.data.local.LanguageCatalog
import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.model.Mood
import com.example.quietlamp.data.remote.EpisodeApiClient
import com.example.quietlamp.data.repository.EpisodeRepository
import com.example.quietlamp.data.repository.PlayableSource
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class LocalStorageInstrumentedTest {

    private val context: Context
        get() = ApplicationProvider.getApplicationContext()

    @Test
    fun languageCatalogReadsArraysAndLocalizedStrings() {
        val catalog = LanguageCatalog(context)
        val options = catalog.getSupportedLanguages()
        assertEquals(listOf("ta", "ml"), options.map { it.code })
        assertEquals(listOf("தமிழ்", "മലയാളം"), options.map { it.nativeLabel })

        val taTitle = catalog.localizedContext(context, "ta").getString(R.string.home_title)
        val mlTitle = catalog.localizedContext(context, "ml").getString(R.string.home_title)
        assertNotEquals(taTitle, mlTitle)
    }

    @Test
    fun cacheAndOfflineFileResolutionPreferDownloadedAudio() = runBlocking {
        val cacheStore = EpisodeCacheStore(context)
        val downloadStore = DownloadFileStore(context)
        val repo = EpisodeRepository(
            apiClient = EpisodeApiClient("https://bible.tushar-ikontel.workers.dev"),
            cacheStore = cacheStore,
            downloadStore = downloadStore,
        )

        val episode = Episode(
            id = "test-ep-01",
            title = "Test Episode",
            mood = Mood.CANT_SLEEP,
            durationSec = 4,
            audioPath = "/v1/audio/ta/sample-cant-sleep-01.wav",
            version = 1,
        )

        cacheStore.writeRawJson(
            "ta",
            """[{"id":"test-ep-01","title":"Test Episode","mood":"cant_sleep","durationSec":4,"audioPath":"/v1/audio/ta/sample-cant-sleep-01.wav","version":1}]""",
        )
        val cached = repo.getCachedEpisodes("ta")
        assertEquals(1, cached.size)

        // Before download: resolves remote stream URL
        val remoteSource = repo.resolvePlayableSource("ta", episode)
        assertTrue(remoteSource is PlayableSource.RemoteStream)

        // After writing downloaded file: resolves local file:// URI for offline playback
        val localFile = downloadStore.fileFor("ta", episode)
        localFile.writeBytes(byteArrayOf(1, 2, 3, 4))
        downloadStore.refreshForLanguage("ta")

        val offlineSource = repo.resolvePlayableSource("ta", episode)
        assertTrue(offlineSource is PlayableSource.LocalFile)

        repo.deleteDownload("ta", episode)
    }
}
