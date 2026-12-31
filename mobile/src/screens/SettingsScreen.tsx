import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, Typography } from "../theme/theme";
import { SUPPORTED_LANGUAGES, labelForLanguage, translate } from "../i18n/locales";
import type { AppSettings } from "../types/episode";
import { formatReminderTime } from "../utils/formatters";

interface SettingsScreenProps {
  settings: AppSettings;
  permissionWarning: boolean;
  onBack: () => void;
  onChangeLanguage: (langCode: string) => void;
  onToggleReminder: (enabled: boolean) => void;
  onSetReminderTime: (hour: number, minute: number) => void;
}

const BEDTIME_PRESETS: ReadonlyArray<{ hour: number; minute: number }> = [
  { hour: 20, minute: 30 },
  { hour: 21, minute: 0 },
  { hour: 21, minute: 30 },
  { hour: 22, minute: 0 },
];

export function SettingsScreen({
  settings,
  permissionWarning,
  onBack,
  onChangeLanguage,
  onToggleReminder,
  onSetReminderTime,
}: SettingsScreenProps) {
  const lang = settings.selectedLang ?? "en";
  const [pickerVisible, setPickerVisible] = useState(false);
  const [draftHour, setDraftHour] = useState(settings.reminderHour);
  const [draftMinute, setDraftMinute] = useState(settings.reminderMinute);

  const openPicker = () => {
    setDraftHour(settings.reminderHour);
    setDraftMinute(settings.reminderMinute);
    setPickerVisible(true);
  };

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
        <Text style={styles.topTitle}>{translate(lang, "settingsTitle")}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Language Card */}
        <View style={styles.card}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="language" size={22} color={Colors.primary} />
            <Text style={styles.sectionTitle}>
              {translate(lang, "settingsLanguageSection")}
            </Text>
          </View>
          <Text style={styles.sectionSub}>
            {translate(lang, "settingsCurrentLanguage")}: {labelForLanguage(lang)}
          </Text>

          <View style={styles.optionList}>
            {SUPPORTED_LANGUAGES.map((option) => {
              const selected = option.code.toLowerCase() === lang.toLowerCase();
              return (
                <Pressable
                  key={option.code}
                  onPress={() => onChangeLanguage(option.code)}
                  style={[styles.langRow, selected && styles.langRowSelected]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text style={styles.langLabel}>{option.nativeLabel}</Text>
                  <Ionicons
                    name={selected ? "radio-button-on" : "radio-button-off"}
                    size={22}
                    color={selected ? Colors.primary : Colors.onSurfaceVariant}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Daily Reminder Card */}
        <View style={styles.card}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="notifications-outline" size={22} color={Colors.primary} />
            <Text style={styles.sectionTitle}>
              {translate(lang, "settingsReminderSection")}
            </Text>
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.toggleTitle}>
                {translate(lang, "settingsReminderToggle")}
              </Text>
              <Text style={styles.sectionSub}>
                {translate(lang, "settingsReminderSubtitle")}
              </Text>
            </View>
            <Switch
              value={settings.reminderEnabled}
              onValueChange={onToggleReminder}
              trackColor={{ false: Colors.surfaceVariant, true: Colors.primaryContainer }}
              thumbColor={settings.reminderEnabled ? Colors.primary : Colors.onSurfaceVariant}
            />
          </View>

          {permissionWarning ? (
            <Text style={styles.warningText}>
              {translate(lang, "settingsReminderPermissionNeeded")}
            </Text>
          ) : null}

          <View style={styles.divider} />

          <View style={styles.timeSectionRow}>
            <View>
              <Text style={styles.sectionSub}>
                {translate(lang, "settingsReminderTimeLabel")}
              </Text>
              <Text style={styles.timeDisplay}>
                {formatReminderTime(settings.reminderHour, settings.reminderMinute)}
              </Text>
            </View>
            <Pressable onPress={openPicker} style={styles.outlineButton}>
              <Text style={styles.outlineButtonText}>
                {translate(lang, "settingsChangeTime")}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalScrim}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {translate(lang, "settingsReminderTimeLabel")}
            </Text>

            <Text style={styles.modalPreview}>
              {formatReminderTime(draftHour, draftMinute)}
            </Text>

            <View style={styles.stepperRow}>
              <View style={styles.stepperCol}>
                <Pressable
                  onPress={() => setDraftHour((h) => (h + 1) % 24)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="chevron-up" size={24} color={Colors.primary} />
                </Pressable>
                <Text style={styles.stepVal}>{String(draftHour).padStart(2, "0")}</Text>
                <Pressable
                  onPress={() => setDraftHour((h) => (h + 23) % 24)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="chevron-down" size={24} color={Colors.primary} />
                </Pressable>
              </View>
              <Text style={styles.stepColon}>:</Text>
              <View style={styles.stepperCol}>
                <Pressable
                  onPress={() => setDraftMinute((m) => (m + 5) % 60)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="chevron-up" size={24} color={Colors.primary} />
                </Pressable>
                <Text style={styles.stepVal}>{String(draftMinute).padStart(2, "0")}</Text>
                <Pressable
                  onPress={() => setDraftMinute((m) => (m + 55) % 60)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="chevron-down" size={24} color={Colors.primary} />
                </Pressable>
              </View>
            </View>

            <View style={styles.presetsRow}>
              {BEDTIME_PRESETS.map((preset) => (
                <Pressable
                  key={`${preset.hour}:${preset.minute}`}
                  onPress={() => {
                    setDraftHour(preset.hour);
                    setDraftMinute(preset.minute);
                  }}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetChipText}>
                    {formatReminderTime(preset.hour, preset.minute)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setPickerVisible(false)}
                style={styles.modalBtn}
              >
                <Text style={styles.modalCancel}>{translate(lang, "actionCancel")}</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  onSetReminderTime(draftHour, draftMinute);
                  setPickerVisible(false);
                }}
                style={styles.modalBtn}
              >
                <Text style={styles.modalConfirm}>{translate(lang, "actionOk")}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    padding: 16,
    gap: 18,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.outline,
    padding: 16,
    gap: 12,
  },
  sectionHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionTitle: {
    ...Typography.titleLarge,
    color: Colors.onBackground,
  },
  sectionSub: {
    ...Typography.bodyMedium,
    color: Colors.onSurfaceVariant,
  },
  optionList: {
    gap: 10,
  },
  langRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.outline,
  },
  langRowSelected: {
    backgroundColor: Colors.surfaceVariant,
    borderColor: Colors.primary,
  },
  langLabel: {
    ...Typography.titleMedium,
    color: Colors.onBackground,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 56,
  },
  toggleTextWrap: {
    flex: 1,
    gap: 4,
  },
  toggleTitle: {
    ...Typography.titleMedium,
    color: Colors.onBackground,
  },
  warningText: {
    ...Typography.bodyMedium,
    color: Colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.outline,
  },
  timeSectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  timeDisplay: {
    ...Typography.headline,
    color: Colors.primary,
    marginTop: 4,
  },
  outlineButton: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineButtonText: {
    ...Typography.labelLarge,
    color: Colors.primary,
  },
  modalScrim: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.outline,
    padding: 20,
    alignItems: "center",
    gap: 16,
  },
  modalTitle: {
    ...Typography.titleLarge,
    color: Colors.onBackground,
  },
  modalPreview: {
    ...Typography.headline,
    color: Colors.primary,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  stepperCol: {
    alignItems: "center",
    gap: 6,
  },
  stepBtn: {
    minWidth: 56,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: Colors.surfaceVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    ...Typography.headline,
    color: Colors.onBackground,
  },
  stepColon: {
    ...Typography.headline,
    color: Colors.onSurfaceVariant,
  },
  presetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  presetChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: Colors.surfaceVariant,
    justifyContent: "center",
  },
  presetChipText: {
    ...Typography.labelMedium,
    color: Colors.secondary,
  },
  modalActions: {
    flexDirection: "row",
    alignSelf: "flex-end",
    gap: 12,
  },
  modalBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  modalCancel: {
    ...Typography.labelLarge,
    color: Colors.onSurfaceVariant,
  },
  modalConfirm: {
    ...Typography.labelLarge,
    color: Colors.primary,
  },
});
