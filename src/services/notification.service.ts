import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { ScheduleBlock } from '../types/models';
import { parseTimeHHmm } from '../utils/date.utils';

const CHANNEL_ID = 'jadwal-h30';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Computes the H-30 minute trigger time and handles midnight wrap-around (00:00–00:29 -> 23:30–23:59 previous day).
 */
export function computeH30Trigger(
  dayOfWeek: number,
  startTime: string
): { hour: number; minute: number; adjustedIsoDay: number } {
  const { hour, minute } = parseTimeHHmm(startTime);
  let totalMinutes = hour * 60 + minute - 30;
  let adjustedIsoDay = dayOfWeek;

  if (totalMinutes < 0) {
    totalMinutes += 24 * 60;
    adjustedIsoDay = dayOfWeek === 1 ? 7 : dayOfWeek - 1;
  }

  return {
    hour: Math.floor(totalMinutes / 60),
    minute: totalMinutes % 60,
    adjustedIsoDay,
  };
}

/**
 * Converts ISO day of week (1 = Senin .. 7 = Minggu) to Expo Notifications weekday (1 = Sunday .. 7 = Saturday).
 */
function isoDayToExpoWeekday(isoDay: number): number {
  return isoDay === 7 ? 1 : isoDay + 1;
}

export const notificationService = {
  async initChannelAndPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Pengingat Jadwal (H-30)',
          importance: Notifications.AndroidImportance.HIGH,
        });
      } catch {
        // Ignore channel setup errors on environments that do not support it (e.g. Expo Go)
      }
    }

    if (!Device.isDevice) {
      return false;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      if (existingStatus === 'granted') {
        return true;
      }

      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  },

  async cancel(notificationId?: string): Promise<void> {
    if (!notificationId) return;
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch {
      // Ignore if notification already fired or was removed
    }
  },

  async cancelAll(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      // Ignore if unsupported in current environment
    }
  },

  async scheduleH30(schedule: ScheduleBlock): Promise<string | null> {
    if (schedule.notificationId) {
      await this.cancel(schedule.notificationId);
    }

    if (!schedule.reminderEnabled) {
      return null;
    }

    const hasPermission = await this.initChannelAndPermissions();
    if (!hasPermission) {
      return null;
    }

    const content: Notifications.NotificationContentInput = {
      title: 'Pengingat Jadwal (30 Menit Lagi)',
      body: `${schedule.title} akan dimulai pukul ${schedule.startTime}`,
      sound: true,
    };

    if (schedule.isRecurring) {
      const { hour, minute, adjustedIsoDay } = computeH30Trigger(
        schedule.dayOfWeek,
        schedule.startTime
      );
      const weekday = isoDayToExpoWeekday(adjustedIsoDay);

      return await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour,
          minute,
          channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
        },
      });
    }

    if (!schedule.specificDate) {
      return null;
    }

    const [year, month, day] = schedule.specificDate.split('-').map((v) => parseInt(v, 10));
    const { hour, minute } = parseTimeHHmm(schedule.startTime);
    const eventDate = new Date(year, month - 1, day, hour, minute, 0, 0);
    const triggerDate = new Date(eventDate.getTime() - 30 * 60 * 1000);

    if (triggerDate.getTime() <= Date.now()) {
      return null;
    }

    return await Notifications.scheduleNotificationAsync({
      content,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });
  },
};
