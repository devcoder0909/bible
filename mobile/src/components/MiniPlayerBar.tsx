import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, Typography } from "../theme/theme";
import { translate } from "../i18n/locales";

interface MiniPlayerBarProps {
  lang: string | null;
  title: string;
  isPlaying: boolean;
  onOpenPlayer: () => void;
  onTogglePlayPause: () => void;
}

export const MiniPlayerBar = React.memo(function MiniPlayerBar({
  lang,
  title,
  isPlaying,
  onOpenPlayer,
  onTogglePlayPause,
}: MiniPlayerBarProps) {
  return (
    <Pressable
      onPress={onOpenPlayer}
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <Ionicons name="moon" size={24} color={Colors.primary} />
      <View style={styles.textWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.subtitle}>
          {translate(lang, isPlaying ? "miniPlayerPlaying" : "miniPlayerPaused")}
        </Text>
      </View>
      <Pressable
        onPress={onTogglePlayPause}
        hitSlop={8}
        style={styles.playButton}
        accessibilityRole="button"
        accessibilityLabel={translate(lang, isPlaying ? "cdPause" : "cdPlay")}
      >
        <Ionicons
          name={isPlaying ? "pause" : "play"}
          size={26}
          color={Colors.primary}
        />
      </Pressable>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceVariant,
    borderTopWidth: 1,
    borderTopColor: Colors.outline,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    ...Typography.titleMedium,
    color: Colors.onBackground,
  },
  subtitle: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
  },
  playButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
