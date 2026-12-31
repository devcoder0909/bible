package com.example.quietlamp.worker

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.workDataOf
import com.example.quietlamp.data.model.Episode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

enum class DownloadStatus {
    NOT_DOWNLOADED,
    DOWNLOADING,
    DOWNLOADED,
    FAILED,
}

data class EpisodeDownloadState(
    val status: DownloadStatus = DownloadStatus.NOT_DOWNLOADED,
    val progressPercent: Int = 0,
)

class EpisodeDownloadManager(private val context: Context) {

    private val workManager: WorkManager
        get() = WorkManager.getInstance(context)

    fun enqueueDownload(lang: String, episode: Episode) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val input = workDataOf(
            EpisodeDownloadWorker.KEY_LANG to lang,
            EpisodeDownloadWorker.KEY_EPISODE_ID to episode.id,
            EpisodeDownloadWorker.KEY_AUDIO_PATH to episode.audioPath,
            EpisodeDownloadWorker.KEY_VERSION to episode.version,
        )

        val request = OneTimeWorkRequestBuilder<EpisodeDownloadWorker>()
            .setConstraints(constraints)
            .setInputData(input)
            .build()

        workManager.enqueueUniqueWork(
            EpisodeDownloadWorker.uniqueWorkName(episode.id),
            ExistingWorkPolicy.KEEP,
            request,
        )
    }

    fun cancelDownload(episodeId: String) {
        workManager.cancelUniqueWork(EpisodeDownloadWorker.uniqueWorkName(episodeId))
    }

    fun observeDownloadWork(episodeId: String): Flow<EpisodeDownloadState> =
        workManager.getWorkInfosForUniqueWorkFlow(EpisodeDownloadWorker.uniqueWorkName(episodeId))
            .map { infos ->
                val info = infos.firstOrNull() ?: return@map EpisodeDownloadState()
                when (info.state) {
                    WorkInfo.State.ENQUEUED,
                    WorkInfo.State.RUNNING,
                    WorkInfo.State.BLOCKED -> EpisodeDownloadState(
                        status = DownloadStatus.DOWNLOADING,
                        progressPercent = info.progress.getInt(EpisodeDownloadWorker.KEY_PROGRESS, 0),
                    )
                    WorkInfo.State.SUCCEEDED -> EpisodeDownloadState(
                        status = DownloadStatus.DOWNLOADED,
                        progressPercent = 100,
                    )
                    WorkInfo.State.FAILED -> EpisodeDownloadState(
                        status = DownloadStatus.FAILED,
                        progressPercent = 0,
                    )
                    WorkInfo.State.CANCELLED -> EpisodeDownloadState()
                }
            }
}
