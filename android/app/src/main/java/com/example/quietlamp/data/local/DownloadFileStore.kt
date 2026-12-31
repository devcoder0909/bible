package com.example.quietlamp.data.local

import android.content.Context
import com.example.quietlamp.data.model.Episode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.io.File

class DownloadFileStore(private val context: Context) {

    private val _downloadedIdsByLang = MutableStateFlow<Map<String, Set<String>>>(emptyMap())
    val downloadedIdsByLang: StateFlow<Map<String, Set<String>>> = _downloadedIdsByLang.asStateFlow()

    private fun safeLang(lang: String): String {
        val normalized = lang.trim().lowercase()
        require(LANG_REGEX.matches(normalized)) { "Invalid language code" }
        return normalized
    }

    private fun safeEpisodeId(id: String): String {
        require(ID_REGEX.matches(id)) { "Invalid episode id" }
        return id
    }

    private fun safeExtension(audioPath: String): String {
        val ext = audioPath.substringAfterLast('.', "").lowercase()
        return if (ext in ALLOWED_EXTENSIONS) ".$ext" else ".audio"
    }

    private fun langDir(lang: String): File =
        File(context.filesDir, "offline_audio/${safeLang(lang)}").apply { mkdirs() }

    fun fileFor(lang: String, episode: Episode): File {
        val id = safeEpisodeId(episode.id)
        val ext = safeExtension(episode.audioPath)
        return File(langDir(lang), "${id}_v${episode.version}${ext}")
    }

    fun tempFileFor(lang: String, episode: Episode): File {
        val target = fileFor(lang, episode)
        return File(target.parentFile, "${target.name}.part")
    }

    fun getDownloadedFile(lang: String, episode: Episode): File? {
        val file = fileFor(lang, episode)
        return if (file.exists() && file.isFile && file.length() > 0L) file else null
    }

    fun cleanupOldVersions(lang: String, episode: Episode) {
        val id = safeEpisodeId(episode.id)
        val currentName = fileFor(lang, episode).name
        val prefix = "${id}_v"
        langDir(lang).listFiles()?.forEach { candidate ->
            if (candidate.name.startsWith(prefix) && candidate.name != currentName) {
                candidate.delete()
            }
        }
    }

    fun deleteEpisode(lang: String, episode: Episode) {
        val id = safeEpisodeId(episode.id)
        val prefix = "${id}_v"
        langDir(lang).listFiles()?.forEach { candidate ->
            if (candidate.name.startsWith(prefix)) {
                candidate.delete()
            }
        }
        refreshForLanguage(lang)
    }

    fun refreshForLanguage(lang: String) {
        val code = safeLang(lang)
        val dir = langDir(code)
        val ids = dir.listFiles()
            ?.asSequence()
            ?.filter { it.isFile && !it.name.endsWith(".part") && it.length() > 0L }
            ?.mapNotNull { file ->
                val idx = file.name.lastIndexOf("_v")
                if (idx > 0) file.name.substring(0, idx) else null
            }
            ?.toSet()
            .orEmpty()

        _downloadedIdsByLang.value = _downloadedIdsByLang.value + (code to ids)
    }

    private companion object {
        val LANG_REGEX = Regex("^[a-z]{2,3}(?:-[a-z]{2,4})?$")
        val ID_REGEX = Regex("^[a-zA-Z0-9_-]{1,80}$")
        val ALLOWED_EXTENSIONS = setOf("mp3", "m4a", "aac", "ogg", "opus", "wav")
    }
}
