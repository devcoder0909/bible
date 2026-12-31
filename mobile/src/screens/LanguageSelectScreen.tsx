import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, Typography } from "../theme/theme";
import { SUPPORTED_LANGUAGES, translate } from "../i18n/locales";

interface LanguageSelectScreenProps {
  onSelectLanguage: (langCode: string) => void;
}

export function LanguageSelectScreen({ onSelectLanguage }: LanguageSelectScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.iconBadge}>
          <Ionicons name="moon" size={44} color={Colors.primary} />
        </View>

        <Text style={styles.brand}>{translate("en", "appName")}</Text>
        <Text style={styles.title}>{translate("en", "languageSelectTitle")}</Text>
        <Text style={styles.subtitle}>{translate("en", "languageSelectSubtitle")}</Text>

        <View style={styles.cardsWrap}>
          {SUPPORTED_LANGUAGES.map((option) => (
            <Pressable
              key={option.code}
              onPress={() => onSelectLanguage(option.code)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              accessibilityRole="button"
              accessibilityLabel={option.nativeLabel}
            >
              <Text style={styles.cardLabel}>{option.nativeLabel}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.hint}>{translate("en", "languageSelectHint")}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  iconBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: Colors.surfaceVariant,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  brand: {
    ...Typography.titleMedium,
    color: Colors.primary,
    marginBottom: 8,
  },
  title: {
    ...Typography.headline,
    color: Colors.onBackground,
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    ...Typography.bodyLarge,
    color: Colors.onSurfaceVariant,
    textAlign: "center",
    marginBottom: 32,
  },
  cardsWrap: {
    width: "100%",
    gap: 14,
  },
  card: {
    width: "100%",
    minHeight: 76,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.outline,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  cardPressed: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceVariant,
  },
  cardLabel: {
    ...Typography.headline,
    color: Colors.onBackground,
    textAlign: "center",
  },
  hint: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
    textAlign: "center",
    marginTop: 28,
  },
});
