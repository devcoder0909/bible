package com.example.quietlamp.worker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.example.quietlamp.QuietLampApplication
import com.example.quietlamp.data.model.Episode
import com.example.quietlamp.data.model.Mood
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

class EpisodeDownloadWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val lang = inputData.getString(KEY_LANG)?.trim()?.lowercase() ?: return Result.failure()
        val episodeId = inputData.getString(KEY_EPISODE_ID)?.trim() ?: return Result.failure()
        val audioPath = inputData.getString(KEY_AUDIO_PATH)?.trim() ?: return Result.failure()
        val version = inputData.getInt(KEY_VERSION, 1)

        val container = (applicationContext as QuietLampApplication).container
        val downloadStore = container.downloadStore
        val episode = Episode(
            id = episodeId,
            title = "",
            mood = Mood.CANT_SLEEP,
            durationSec = 0,
            audioPath = audioPath,
            version = version,
        )

        val targetFile = downloadStore.fileFor(lang, episode)
        if (targetFile.exists() && targetFile.length() > 0L) {
            downloadStore.refreshForLanguage(lang)
            return Result.success()
        }

        val tempFile = downloadStore.tempFileFor(lang, episode)
        val url = container.episodeRepository.buildAudioUrl(audioPath)
        val connection = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 15_000
            readTimeout = 30_000
        }

        return try {
            val status = connection.responseCode
            if (status !in 200..299) {
                if (status in 500..599) return Result.retry()
                return Result.failure()
            }

            val totalBytes = connection.contentLengthLong
            var downloadedBytes = 0L
            var lastReportedPct = -1

            connection.inputStream.use { input ->
                FileOutputStream(tempFile).use { output ->
                    val buffer = ByteArray(8 * 1024)
                    while (true) {
                        if (isStopped) {
                            tempFile.delete()
                            return Result.failure()
                        }
                        val read = input.read(buffer)
                        if (read == -1) break
                        output.write(buffer, 0, read)
                        downloadedBytes += read

                        if (totalBytes > 0L) {
                            val pct = ((downloadedBytes * 100L) / totalBytes).toInt().coerceIn(0, 100)
                            if (pct != lastReportedPct) {
                                lastReportedPct = pct
                                setProgress(workDataOf(KEY_PROGRESS to pct))
                            }
                        }
                    }
                }
            }

            if (targetFile.exists()) {
                targetFile.delete()
            }
            if (!tempFile.renameTo(targetFile)) {
                tempFile.copyTo(targetFile, overwrite = true)
                tempFile.delete()
            }

            downloadStore.cleanupOldVersions(lang, episode)
            downloadStore.refreshForLanguage(lang)
            Result.success()
        } catch (_: IOException) {
            tempFile.delete()
            Result.retry()
        } catch (_: Exception) {
            tempFile.delete()
            Result.failure()
        } finally {
            connection.disconnect()
        }
    }

    companion object {
        const val KEY_LANG = "lang"
        const val KEY_EPISODE_ID = "episode_id"
        const val KEY_AUDIO_PATH = "audio_path"
        const val KEY_VERSION = "version"
        const val KEY_PROGRESS = "progress"

        fun uniqueWorkName(episodeId: String): String = "download_$episodeId"
    }
}
