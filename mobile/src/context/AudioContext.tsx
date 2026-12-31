import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioStatus,
} from "expo-audio";
import type { Episode } from "../types/episode";
import { buildAudioUrl } from "../services/api";
import {
  deleteEpisodeAudio,
  downloadEpisodeAudio,
  getDownloadedAudioUri,
  listDownloadedEpisodeIds,
} from "../services/downloads";
import { translate } from "../i18n/locales";

export type DownloadStatus = "idle" | "downloading" | "downloaded" | "failed";

export interface DownloadEntry {
  status: DownloadStatus;
  progressPercent: number;
}

export interface SleepTimerState {
  selectedMinutes: number | null;
  remainingSeconds: number;
  justFinished: boolean;
}

interface AudioContextValue {
  currentEpisode: Episode | null;
  isOfflineSource: boolean;
  status: AudioStatus;
  hasPlaybackError: boolean;
  sleepTimer: SleepTimerState;
  downloadedIdsByLang: Record<string, Set<string>>;
  downloadStates: Record<string, DownloadEntry>;
  playOrResumeEpisode: (lang: string, episode: Episode) => void;
  togglePlayPause: () => void;
  seekToSeconds: (seconds: number) => void;
  seekBySeconds: (deltaSeconds: number) => void;
  setSleepTimerMinutes: (minutes: number | null) => void;
  refreshDownloadedForLang: (lang: string) => void;
  startDownload: (lang: string, episode: Episode) => void;
  cancelOrRemoveDownload: (lang: string, episode: Episode) => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export const SLEEP_TIMER_PRESETS = [5, 10, 20] as const;

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
  const [isOfflineSource, setIsOfflineSource] = useState(false);
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    selectedMinutes: null,
    remainingSeconds: 0,
    justFinished: false,
  });
  const [downloadedIdsByLang, setDownloadedIdsByLang] = useState<Record<string, Set<string>>>({});
  const [downloadStates, setDownloadStates] = useState<Record<string, DownloadEntry>>({});

  const sleepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const downloadControllersRef = useRef<Record<string, AbortController>>({});
  const currentEpisodeRef = useRef<Episode | null>(null);
  currentEpisodeRef.current = currentEpisode;

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    }).catch(() => {});

    return () => {
      if (sleepIntervalRef.current) {
        clearInterval(sleepIntervalRef.current);
      }
      Object.values(downloadControllersRef.current).forEach((ctrl) => ctrl.abort());
    };
  }, []);

  const refreshDownloadedForLang = useCallback((lang: string) => {
    const ids = listDownloadedEpisodeIds(lang);
    setDownloadedIdsByLang((prev) => ({ ...prev, [lang]: ids }));
  }, []);

  const playOrResumeEpisode = useCallback(
    (lang: string, episode: Episode) => {
      const localUri = getDownloadedAudioUri(lang, episode);
      const uri = localUri ?? buildAudioUrl(episode.audioPath);
      setIsOfflineSource(localUri !== null);

      if (currentEpisodeRef.current?.id === episode.id && status.isLoaded) {
        if (status.didJustFinish) {
          player.seekTo(0).catch(() => {});
        }
        if (!status.playing) {
          player.volume = 1;
          player.play();
        }
        return;
      }

      setCurrentEpisode(episode);
      player.volume = 1;
      player.replace({ uri });
      try {
        player.setActiveForLockScreen(
          true,
          {
            title: episode.title,
            artist: translate(lang, "appName"),
          },
          {
            showSeekForward: true,
            showSeekBackward: true,
          },
        );
      } catch {
        // Lock screen integration is only active in dev/EAS builds, safe to ignore in Expo Go
      }
      player.play();
    },
    [player, status.didJustFinish, status.isLoaded, status.playing],
  );

  const togglePlayPause = useCallback(() => {
    if (status.playing) {
      player.pause();
    } else {
      if (status.didJustFinish) {
        player.seekTo(0).catch(() => {});
      }
      player.volume = 1;
      player.play();
    }
  }, [player, status.didJustFinish, status.playing]);

  const seekToSeconds = useCallback(
    (seconds: number) => {
      const maxDur = status.duration > 0 ? status.duration : Number.MAX_SAFE_INTEGER;
      const clamped = Math.max(0, Math.min(seconds, maxDur));
      player.seekTo(clamped).catch(() => {});
    },
    [player, status.duration],
  );

  const seekBySeconds = useCallback(
    (deltaSeconds: number) => {
      seekToSeconds(status.currentTime + deltaSeconds);
    },
    [seekToSeconds, status.currentTime],
  );

  const setSleepTimerMinutes = useCallback(
    (minutes: number | null) => {
      if (sleepIntervalRef.current) {
        clearInterval(sleepIntervalRef.current);
        sleepIntervalRef.current = null;
      }

      if (minutes === null) {
        player.volume = 1;
        setSleepTimer({ selectedMinutes: null, remainingSeconds: 0, justFinished: false });
        return;
      }

      let remaining = Math.max(1, minutes * 60);
      setSleepTimer({
        selectedMinutes: minutes,
        remainingSeconds: remaining,
        justFinished: false,
      });

      sleepIntervalRef.current = setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          if (remaining <= 2 && player.playing) {
            player.volume = remaining / 3;
          }
          setSleepTimer({
            selectedMinutes: minutes,
            remainingSeconds: remaining,
            justFinished: false,
          });
          return;
        }

        if (sleepIntervalRef.current) {
          clearInterval(sleepIntervalRef.current);
          sleepIntervalRef.current = null;
        }
        if (player.playing) {
          player.pause();
        }
        player.volume = 1;
        setSleepTimer({
          selectedMinutes: null,
          remainingSeconds: 0,
          justFinished: true,
        });
      }, 1000);
    },
    [player],
  );

  const startDownload = useCallback(
    (lang: string, episode: Episode) => {
      if (downloadControllersRef.current[episode.id]) return;

      const controller = new AbortController();
      downloadControllersRef.current[episode.id] = controller;
      setDownloadStates((prev) => ({
        ...prev,
        [episode.id]: { status: "downloading", progressPercent: 0 },
      }));

      downloadEpisodeAudio(
        lang,
        episode,
        (pct) => {
          setDownloadStates((prev) => ({
            ...prev,
            [episode.id]: { status: "downloading", progressPercent: pct },
          }));
        },
        controller.signal,
      )
        .then(() => {
          delete downloadControllersRef.current[episode.id];
          refreshDownloadedForLang(lang);
          setDownloadStates((prev) => ({
            ...prev,
            [episode.id]: { status: "downloaded", progressPercent: 100 },
          }));
          if (currentEpisodeRef.current?.id === episode.id) {
            setIsOfflineSource(true);
          }
        })
        .catch(() => {
          const aborted = controller.signal.aborted;
          delete downloadControllersRef.current[episode.id];
          setDownloadStates((prev) => ({
            ...prev,
            [episode.id]: {
              status: aborted ? "idle" : "failed",
              progressPercent: 0,
            },
          }));
        });
    },
    [refreshDownloadedForLang],
  );

  const cancelOrRemoveDownload = useCallback(
    (lang: string, episode: Episode) => {
      const activeController = downloadControllersRef.current[episode.id];
      if (activeController) {
        activeController.abort();
        delete downloadControllersRef.current[episode.id];
      }
      deleteEpisodeAudio(lang, episode);
      refreshDownloadedForLang(lang);
      setDownloadStates((prev) => ({
        ...prev,
        [episode.id]: { status: "idle", progressPercent: 0 },
      }));
      if (currentEpisodeRef.current?.id === episode.id) {
        setIsOfflineSource(false);
      }
    },
    [refreshDownloadedForLang],
  );

  return (
    <AudioContext.Provider
      value={{
        currentEpisode,
        isOfflineSource,
        status,
        hasPlaybackError: Boolean(status.error),
        sleepTimer,
        downloadedIdsByLang,
        downloadStates,
        playOrResumeEpisode,
        togglePlayPause,
        seekToSeconds,
        seekBySeconds,
        setSleepTimerMinutes,
        refreshDownloadedForLang,
        startDownload,
        cancelOrRemoveDownload,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error("useAudio must be used inside AudioProvider");
  }
  return ctx;
}
