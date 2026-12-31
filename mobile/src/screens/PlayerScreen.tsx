import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, Typography } from "../theme/theme";
import { MOOD_STRING_KEYS, translate } from "../i18n/locales";
import type { Episode } from "../types/episode";
import { formatClockSeconds } from "../utils/formatters";
import { SLEEP_TIMER_PRESETS, useAudio } from "../context/AudioContext";

interface PlayerScreenProps {
  lang: string;
  episode: Episode | null;
  onBack: () => void;
}

export function PlayerScreen({ lang, episode, onBack }: PlayerScreenProps) {
  const {
    currentEpisode,
    isOfflineSource,
    status,
    hasPlaybackError,
    sleepTimer,
    downloadedIdsByLang,
    downloadStates,
    playOrResumeEpisode,
    togglePlayPause,
    seekToSeconds,
    seekBySeconds,
    setSleepTimerMinutes,
    startDownload,
    cancelOrRemoveDownload,
  } = useAudio();

  const [scrubValue, setScrubValue] = useState<number | null>(null);

  useEffect(() => {
    if (episode) {
      playOrResumeEpisode(lang, episode);
    }
    // Only auto-start when opening or switching episode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episode?.id, lang]);

  if (!episode) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <Pressable
            onPress={onBack}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={translate(lang, "cdBack")}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.onBackground} />
          </Pressable>
          <Text style={styles.topTitle}>{translate(lang, "playerTitle")}</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>{translate(lang, "episodeNotFound")}</Text>
          <Pressable onPress={onBack} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>{translate(lang, "cdBack")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isCurrent = currentEpisode?.id === episode.id;
  const totalSec = isCurrent && status.duration > 0 ? status.duration : episode.durationSec;
  const livePosSec = isCurrent ? status.currentTime : 0;
  const displayedSec = scrubValue ?? livePosSec;
  const isPlaying = isCurrent && status.playing;
  const isBuffering = isCurrent && status.isBuffering && !isPlaying;

  const isSavedOnDisk = downloadedIdsByLang[lang]?.has(episode.id) ?? false;
  const dlEntry = downloadStates[episode.id];
  const dlStatus = isSavedOnDisk
    ? "downloaded"
    : dlEntry?.status === "downloaded"
      ? "idle"
      : (dlEntry?.status ?? "idle");
  const dlPct = dlEntry?.progressPercent ?? 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable
          onPress={onBack}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={translate(lang, "cdBack")}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.onBackground} />
        </Pressable>
        <Text style={styles.topTitle}>{translate(lang, "playerTitle")}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.artworkCircle}>
          <Ionicons name="moon" size={52} color={Colors.primary} />
        </View>

        <Text style={styles.moodLabel}>{translate(lang, MOOD_STRING_KEYS[episode.mood])}</Text>
        <Text style={styles.episodeTitle}>{episode.title}</Text>
        <Text style={styles.sourceLabel}>
          {translate(
            lang,
            isSavedOnDisk || isOfflineSource ? "sourceOfflineLabel" : "sourceStreamLabel",
          )}
        </Text>

        <View style={styles.sliderWrap}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={Math.max(1, totalSec)}
            value={Math.min(Math.max(0, displayedSec), Math.max(1, totalSec))}
            minimumTrackTintColor={Colors.primary}
            maximumTrackTintColor={Colors.outline}
            thumbTintColor={Colors.primary}
            onValueChange={(val) => setScrubValue(val)}
            onSlidingComplete={(val) => {
              seekToSeconds(val);
              setScrubValue(null);
            }}
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatClockSeconds(displayedSec)}</Text>
            <Text style={styles.timeText}>{formatClockSeconds(totalSec)}</Text>
          </View>
        </View>

        <View style={styles.transportRow}>
          <Pressable
            onPress={() => seekBySeconds(-10)}
            style={styles.seekButton}
            accessibilityRole="button"
            accessibilityLabel={translate(lang, "cdReplay10")}
          >
            <Ionicons name="play-back" size={28} color={Colors.onBackground} />
            <Text style={styles.seekText}>-10s</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (!isCurrent) {
                playOrResumeEpisode(lang, episode);
              } else {
                togglePlayPause();
              }
            }}
            style={styles.playFab}
            accessibilityRole="button"
            accessibilityLabel={translate(lang, isPlaying ? "cdPause" : "cdPlay")}
          >
            {isBuffering ? (
              <ActivityIndicator size="large" color={Colors.onPrimary} />
            ) : (
              <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={36}
                color={Colors.onPrimary}
              />
            )}
          </Pressable>

          <Pressable
            onPress={() => seekBySeconds(10)}
            style={styles.seekButton}
            accessibilityRole="button"
            accessibilityLabel={translate(lang, "cdForward10")}
          >
            <Ionicons name="play-forward" size={28} color={Colors.onBackground} />
            <Text style={styles.seekText}>+10s</Text>
          </Pressable>
        </View>

        {isCurrent && hasPlaybackError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorCardText}>{translate(lang, "playerErrorLoad")}</Text>
            <Pressable
              onPress={() => playOrResumeEpisode(lang, episode)}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>{translate(lang, "actionRetry")}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Sleep Timer Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>{translate(lang, "sleepTimerHeading")}</Text>
            {sleepTimer.selectedMinutes !== null && sleepTimer.remainingSeconds > 0 ? (
              <Text style={styles.timerStatus}>
                {translate(lang, "sleepTimerRemaining", {
                  time: formatClockSeconds(sleepTimer.remainingSeconds),
                })}
              </Text>
            ) : sleepTimer.justFinished ? (
              <Text style={styles.timerFinished}>
                {translate(lang, "sleepTimerFinished")}
              </Text>
            ) : null}
          </View>

          <View style={styles.timerRow}>
            <Pressable
              onPress={() => setSleepTimerMinutes(null)}
              style={[
                styles.timerChip,
                sleepTimer.selectedMinutes === null && styles.timerChipActive,
              ]}
            >
              <Text
                style={[
                  styles.timerChipText,
                  sleepTimer.selectedMinutes === null && styles.timerChipTextActive,
                ]}
              >
                {translate(lang, "sleepTimerOff")}
              </Text>
            </Pressable>
            {SLEEP_TIMER_PRESETS.map((mins) => {
              const active = sleepTimer.selectedMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => setSleepTimerMinutes(mins)}
                  style={[styles.timerChip, active && styles.timerChipActive]}
                >
                  <Text style={[styles.timerChipText, active && styles.timerChipTextActive]}>
                    {translate(lang, "sleepTimerMinutes", { min: mins })}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Offline Download Card */}
        {Platform.OS !== "web" ? (
          <View style={styles.card}>
            {dlStatus === "downloading" ? (
              <View style={styles.downloadCol}>
                <Text style={styles.downloadLabel}>
                  {translate(lang, "downloadingProgress", { pct: dlPct })}
                </Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${dlPct}%` }]} />
                </View>
                <Pressable
                  onPress={() => cancelOrRemoveDownload(lang, episode)}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>
                    {translate(lang, "actionCancel")}
                  </Text>
                </Pressable>
              </View>
            ) : dlStatus === "downloaded" ? (
              <View style={styles.downloadedRow}>
                <View style={styles.downloadedLeft}>
                  <Ionicons name="checkmark-circle" size={22} color={Colors.secondary} />
                  <Text style={styles.downloadedText}>
                    {translate(lang, "downloadedReady")}
                  </Text>
                </View>
                <Pressable
                  onPress={() => cancelOrRemoveDownload(lang, episode)}
                  style={styles.deleteButton}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.onSurfaceVariant} />
                  <Text style={styles.deleteText}>{translate(lang, "deleteDownload")}</Text>
                </Pressable>
              </View>
            ) : dlStatus === "failed" ? (
              <Pressable
                onPress={() => startDownload(lang, episode)}
                style={styles.primaryFullButton}
              >
                <Text style={styles.primaryButtonText}>
                  {translate(lang, "downloadFailed")}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => startDownload(lang, episode)}
                style={styles.primaryFullButton}
              >
                <Ionicons name="download-outline" size={20} color={Colors.onPrimary} />
                <Text style={styles.primaryButtonText}>
                  {translate(lang, "downloadAction")}
                </Text>
              </Pressable>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  iconButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    ...Typography.titleLarge,
    color: Colors.onBackground,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
    alignItems: "center",
  },
  artworkCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: Colors.surfaceVariant,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  moodLabel: {
    ...Typography.labelLarge,
    color: Colors.primary,
    marginBottom: 8,
  },
  episodeTitle: {
    ...Typography.headline,
    color: Colors.onBackground,
    textAlign: "center",
    marginBottom: 8,
  },
  sourceLabel: {
    ...Typography.bodyMedium,
    color: Colors.secondary,
    marginBottom: 20,
  },
  sliderWrap: {
    width: "100%",
    marginBottom: 16,
  },
  slider: {
    width: "100%",
    height: 44,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timeText: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
  },
  transportRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
    marginBottom: 24,
  },
  seekButton: {
    minWidth: 56,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  seekText: {
    ...Typography.labelMedium,
    color: Colors.onSurfaceVariant,
  },
  playFab: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  errorCard: {
    width: "100%",
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginBottom: 18,
    gap: 10,
  },
  errorCardText: {
    ...Typography.bodyMedium,
    color: Colors.error,
    textAlign: "center",
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  retryButtonText: {
    ...Typography.labelLarge,
    color: Colors.primary,
  },
  card: {
    width: "100%",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.outline,
    padding: 16,
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },
  cardTitle: {
    ...Typography.titleMedium,
    color: Colors.onBackground,
  },
  timerStatus: {
    ...Typography.labelLarge,
    color: Colors.primary,
  },
  timerFinished: {
    ...Typography.labelMedium,
    color: Colors.secondary,
  },
  timerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  timerChip: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  timerChipActive: {
    backgroundColor: Colors.primaryContainer,
    borderColor: Colors.primary,
  },
  timerChipText: {
    ...Typography.labelMedium,
    color: Colors.onSurfaceVariant,
  },
  timerChipTextActive: {
    color: Colors.onPrimaryContainer,
  },
  primaryFullButton: {
    flexDirection: "row",
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  primaryButton: {
    minHeight: 48,
    minWidth: 140,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    ...Typography.labelLarge,
    color: Colors.onPrimary,
  },
  downloadCol: {
    gap: 10,
  },
  downloadLabel: {
    ...Typography.bodyLarge,
    color: Colors.onBackground,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceVariant,
    overflow: "hidden",
  },
  progressFill: {
    height: 8,
    backgroundColor: Colors.primary,
  },
  secondaryButton: {
    minHeight: 48,
    alignSelf: "flex-start",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  secondaryButtonText: {
    ...Typography.labelLarge,
    color: Colors.primary,
  },
  downloadedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  downloadedLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  downloadedText: {
    ...Typography.bodyLarge,
    color: Colors.secondary,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.outline,
  },
  deleteText: {
    ...Typography.labelMedium,
    color: Colors.onSurfaceVariant,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  emptyText: {
    ...Typography.titleLarge,
    color: Colors.onBackground,
  },
});
