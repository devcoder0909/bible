import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, Typography } from "../theme/theme";
import { MOOD_STRING_KEYS, translate } from "../i18n/locales";
import { MOOD_ORDER, type Episode, type MoodKey } from "../types/episode";
import { formatEpisodeDuration } from "../utils/formatters";
import { useAudio } from "../context/AudioContext";
import { MiniPlayerBar } from "../components/MiniPlayerBar";

interface HomeScreenProps {
  lang: string;
  episodes: Episode[];
  isLoading: boolean;
  isRefreshing: boolean;
  isShowingCachedOffline: boolean;
  hasErrorWithoutData: boolean;
  onRefresh: () => void;
  onOpenEpisode: (episode: Episode) => void;
  onOpenSettings: () => void;
}

interface EpisodeSection {
  mood: MoodKey;
  title: string;
  data: Episode[];
}

interface EpisodeRowProps {
  lang: string;
  episode: Episode;
  isDownloaded: boolean;
  isPlayingThis: boolean;
  onPress: (episode: Episode) => void;
}

const EpisodeRow = React.memo(function EpisodeRow({
  lang,
  episode,
  isDownloaded,
  isPlayingThis,
  onPress,
}: EpisodeRowProps) {
  return (
    <Pressable
      onPress={() => onPress(episode)}
      style={({ pressed }) => [
        styles.episodeCard,
        isPlayingThis && styles.episodeCardActive,
        pressed && styles.episodeCardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={episode.title}
    >
      <View style={styles.episodeTextWrap}>
        <Text style={styles.episodeTitle}>{episode.title}</Text>
        <View style={styles.episodeMetaRow}>
          <Text style={styles.episodeDuration}>
            {formatEpisodeDuration(lang, episode.durationSec)}
          </Text>
          {isDownloaded ? (
            <View style={styles.offlineBadge}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.secondary} />
              <Text style={styles.offlineBadgeText}>
                {translate(lang, "badgeOfflineReady")}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <Ionicons
        name={isPlayingThis ? "pause" : "play"}
        size={26}
        color={Colors.primary}
      />
    </Pressable>
  );
});

export function HomeScreen({
  lang,
  episodes,
  isLoading,
  isRefreshing,
  isShowingCachedOffline,
  hasErrorWithoutData,
  onRefresh,
  onOpenEpisode,
  onOpenSettings,
}: HomeScreenProps) {
  const [selectedMood, setSelectedMood] = useState<MoodKey | null>(null);
  const {
    currentEpisode,
    status,
    downloadedIdsByLang,
    togglePlayPause,
  } = useAudio();

  const downloadedIds = downloadedIdsByLang[lang] ?? new Set<string>();

  const sections = useMemo<EpisodeSection[]>(() => {
    const moodsToRender = selectedMood ? [selectedMood] : MOOD_ORDER;
    return moodsToRender
      .map((mood) => ({
        mood,
        title: translate(lang, MOOD_STRING_KEYS[mood]),
        data: episodes.filter((ep) => ep.mood === mood),
      }))
      .filter((section) => section.data.length > 0);
  }, [episodes, lang, selectedMood]);

  const filterChips = useMemo(
    () => [
      { key: null as MoodKey | null, label: translate(lang, "moodAll") },
      ...MOOD_ORDER.map((mood) => ({
        key: mood as MoodKey | null,
        label: translate(lang, MOOD_STRING_KEYS[mood]),
      })),
    ],
    [lang],
  );

  const renderSectionItem = useCallback(
    ({ item }: { item: Episode }) => (
      <EpisodeRow
        lang={lang}
        episode={item}
        isDownloaded={downloadedIds.has(item.id)}
        isPlayingThis={currentEpisode?.id === item.id && status.playing}
        onPress={onOpenEpisode}
      />
    ),
    [currentEpisode?.id, downloadedIds, lang, onOpenEpisode, status.playing],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: EpisodeSection }) => (
      <Text style={styles.sectionHeader}>{section.title}</Text>
    ),
    [],
  );

  const keyExtractor = useCallback((item: Episode) => item.id, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <View style={styles.topBarTitleWrap}>
          <Text style={styles.topTitle}>{translate(lang, "homeTitle")}</Text>
          <Text style={styles.topSubtitle}>{translate(lang, "homeSubtitle")}</Text>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={onRefresh}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={translate(lang, "cdRefresh")}
          >
            <Ionicons name="refresh" size={24} color={Colors.onBackground} />
          </Pressable>
          <Pressable
            onPress={onOpenSettings}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={translate(lang, "cdSettings")}
          >
            <Ionicons name="settings-outline" size={24} color={Colors.onBackground} />
          </Pressable>
        </View>
      </View>

      {isRefreshing && episodes.length > 0 ? (
        <View style={styles.refreshStrip}>
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      ) : null}

      <View style={styles.chipsContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filterChips}
          keyExtractor={(item) => item.key ?? "all"}
          contentContainerStyle={styles.chipsContent}
          renderItem={({ item }) => {
            const active = selectedMood === item.key;
            return (
              <Pressable
                onPress={() =>
                  setSelectedMood((prev) => (item.key !== null && prev === item.key ? null : item.key))
                }
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {isShowingCachedOffline ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            {translate(lang, "offlineCachedBanner")}
          </Text>
          <Pressable onPress={onRefresh} style={styles.retryInlineButton}>
            <Text style={styles.retryInlineText}>{translate(lang, "actionRetry")}</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.body}>
        {isLoading && episodes.length === 0 ? (
          <View style={styles.centeredState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.stateSubtitle}>{translate(lang, "stateLoading")}</Text>
          </View>
        ) : hasErrorWithoutData ? (
          <View style={styles.centeredState}>
            <Text style={styles.errorTitle}>{translate(lang, "stateErrorTitle")}</Text>
            <Text style={styles.stateSubtitle}>
              {translate(lang, "stateErrorNetwork")}
            </Text>
            <Pressable onPress={onRefresh} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>{translate(lang, "actionRetry")}</Text>
            </Pressable>
          </View>
        ) : sections.length === 0 ? (
          <View style={styles.centeredState}>
            <Text style={styles.emptyTitle}>{translate(lang, "stateEmptyTitle")}</Text>
            <Text style={styles.stateSubtitle}>
              {translate(lang, "stateEmptySubtitle")}
            </Text>
            <Pressable onPress={onRefresh} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>{translate(lang, "actionRetry")}</Text>
            </Pressable>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={keyExtractor}
            renderItem={renderSectionItem}
            renderSectionHeader={renderSectionHeader}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshing={isRefreshing}
            onRefresh={onRefresh}
          />
        )}
      </View>

      {currentEpisode ? (
        <MiniPlayerBar
          lang={lang}
          title={currentEpisode.title}
          isPlaying={status.playing}
          onOpenPlayer={() => onOpenEpisode(currentEpisode)}
          onTogglePlayPause={togglePlayPause}
        />
      ) : null}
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
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  topBarTitleWrap: {
    flex: 1,
    paddingRight: 8,
  },
  topTitle: {
    ...Typography.titleLarge,
    color: Colors.onBackground,
  },
  topSubtitle: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
  },
  topActions: {
    flexDirection: "row",
    gap: 4,
  },
  iconButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  refreshStrip: {
    alignItems: "center",
    paddingVertical: 4,
  },
  chipsContainer: {
    paddingVertical: 6,
  },
  chipsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: Colors.primaryContainer,
    borderColor: Colors.primary,
  },
  chipLabel: {
    ...Typography.labelLarge,
    color: Colors.onSurfaceVariant,
  },
  chipLabelActive: {
    color: Colors.onPrimaryContainer,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surfaceVariant,
    gap: 12,
  },
  offlineBannerText: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  retryInlineButton: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  retryInlineText: {
    ...Typography.labelLarge,
    color: Colors.primary,
  },
  body: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionHeader: {
    ...Typography.titleLarge,
    color: Colors.primary,
    marginTop: 16,
    marginBottom: 10,
  },
  episodeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.outline,
    padding: 16,
    marginBottom: 12,
    minHeight: 76,
    gap: 12,
  },
  episodeCardActive: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  episodeCardPressed: {
    backgroundColor: Colors.surfaceVariant,
  },
  episodeTextWrap: {
    flex: 1,
    gap: 6,
  },
  episodeTitle: {
    ...Typography.titleMedium,
    color: Colors.onBackground,
  },
  episodeMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  episodeDuration: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
  },
  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  offlineBadgeText: {
    ...Typography.labelMedium,
    color: Colors.secondary,
  },
  centeredState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 12,
  },
  emptyTitle: {
    ...Typography.titleLarge,
    color: Colors.onBackground,
    textAlign: "center",
  },
  errorTitle: {
    ...Typography.titleLarge,
    color: Colors.error,
    textAlign: "center",
  },
  stateSubtitle: {
    ...Typography.bodyLarge,
    color: Colors.onSurfaceVariant,
    textAlign: "center",
  },
  primaryButton: {
    minHeight: 48,
    minWidth: 140,
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryButtonText: {
    ...Typography.labelLarge,
    color: Colors.onPrimary,
  },
});
