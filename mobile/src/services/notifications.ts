import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { translate } from "../i18n/locales";
import type { AppSettings } from "../types/episode";

const BEDTIME_CHANNEL_ID = "quietlamp-bedtime";

let handlerConfigured = false;

export function initNotifications(): void {
  if (Platform.OS === "web" || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function syncDailyReminderNotification(
  settings: AppSettings,
): Promise<{ granted: boolean }> {
  if (Platform.OS === "web") {
    return { granted: true };
  }

  initNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!settings.reminderEnabled) {
    return { granted: true };
  }

  const currentPerms = await Notifications.getPermissionsAsync();
  let status = currentPerms.status;
  if (status !== Notifications.PermissionStatus.GRANTED) {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }

  if (status !== Notifications.PermissionStatus.GRANTED) {
    return { granted: false };
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(BEDTIME_CHANNEL_ID, {
      name: translate(settings.selectedLang, "settingsReminderSection"),
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: "default",
    });
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: translate(settings.selectedLang, "notificationReminderTitle"),
      body: translate(settings.selectedLang, "notificationReminderBody"),
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: settings.reminderHour,
      minute: settings.reminderMinute,
      channelId: BEDTIME_CHANNEL_ID,
    },
  });

  return { granted: true };
}
