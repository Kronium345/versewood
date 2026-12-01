import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import { router } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import { Platform } from 'react-native';

import { getDb } from '@/storage/db';
import { getSetting, setSetting } from '@/storage/repositories';
import { t } from '@/strings/en';
import { resolveColor } from '@/theme';

import { showBanner } from './banner';

// Local "story time" reminder (expo-notifications, set up as in Havenly): no push server and
// no token. One optional daily reminder a parent turns on; it never mentions progress,
// streaks or anything about the child (AGENTS.md: No manipulation, Children's privacy).
// While the app is open, it shows as the Dynamic Island banner instead of the system one.

export type StoryTimePrefs = { enabled: boolean; hour: number; minute: number };

export const DEFAULT_PREFS: StoryTimePrefs = { enabled: false, hour: 19, minute: 0 };

const CHANNEL_ID = 'story-time';
export const KIND = 'versewood-story-time';
const KEYS = { enabled: 'storyTime.enabled', hour: 'storyTime.hour', minute: 'storyTime.minute' } as const;

export const supported = Platform.OS !== 'web';

/** Foreground handling, set once by ReminderSync: the banner takes over; the notification still lands in the list. */
export function configureReminders() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function clampTime(hour: number, minute: number) {
  const h = Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_PREFS.hour;
  const m = Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : DEFAULT_PREFS.minute;
  return { hour: h, minute: m };
}

export async function loadPrefs(): Promise<StoryTimePrefs> {
  try {
    const db = await getDb();
    const [enabled, hour, minute] = await Promise.all([
      getSetting(db, KEYS.enabled),
      getSetting(db, KEYS.hour),
      getSetting(db, KEYS.minute),
    ]);
    return {
      enabled: enabled === 'true',
      ...clampTime(hour === null ? DEFAULT_PREFS.hour : Number(hour), minute === null ? DEFAULT_PREFS.minute : Number(minute)),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function savePrefs(prefs: StoryTimePrefs) {
  const db = await getDb();
  const { hour, minute } = clampTime(prefs.hour, prefs.minute);
  await db.withTransactionAsync(async () => {
    await setSetting(db, KEYS.enabled, String(prefs.enabled));
    await setSetting(db, KEYS.hour, String(hour));
    await setSetting(db, KEYS.minute, String(minute));
  });
}

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

/**
 * `denied` only when the system will no longer show the prompt. Android 13+ reports
 * `denied` before the app has ever asked (with `canAskAgain: true`), which is really
 * "not asked yet", so the Settings screen must not say notifications are turned off then.
 */
export async function permissionState(
  getPermissions: () => Promise<{ status: string; canAskAgain: boolean }> = Notifications.getPermissionsAsync,
): Promise<PermissionState> {
  if (!supported) return 'unsupported';
  const { status, canAskAgain } = await getPermissions();
  if (status === 'denied' && canAskAgain) return 'undetermined';
  return status as PermissionState;
}

/** Asks once (only when the parent turns the reminder on); returns whether it can be shown. */
export async function requestPermission(): Promise<boolean> {
  if (!supported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: t.reminders.channelName,
      importance: AndroidImportance.DEFAULT,
      lightColor: resolveColor('primary', 'light'),
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;
  if (!current.canAskAgain) return false;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/** The parts of expo-notifications scheduling uses, so tests can pass a fake. */
export type Scheduler = {
  getAllScheduledNotificationsAsync: () => Promise<{ identifier: string; content: { data?: Record<string, unknown> | null } }[]>;
  cancelScheduledNotificationAsync: (identifier: string) => Promise<void>;
  scheduleNotificationAsync: (request: Notifications.NotificationRequestInput) => Promise<string>;
};

/** Cancels only Versewood's own reminders. */
export async function cancelStoryTime(scheduler: Scheduler = Notifications) {
  if (!supported) return;
  const scheduled = await scheduler.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((request) => request.content.data?.kind === KIND)
      .map((request) => scheduler.cancelScheduledNotificationAsync(request.identifier)),
  );
}

/** Cancels ours, then schedules the daily reminder again if it's on and allowed. */
export async function scheduleStoryTime(
  prefs: StoryTimePrefs,
  {
    scheduler = Notifications,
    permission = permissionState,
  }: { scheduler?: Scheduler; permission?: () => Promise<PermissionState> } = {},
) {
  if (!supported) return;
  await cancelStoryTime(scheduler);
  if (!prefs.enabled) return;
  if ((await permission()) !== 'granted') return;
  const { hour, minute } = clampTime(prefs.hour, prefs.minute);
  await scheduler.scheduleNotificationAsync({
    content: { title: t.reminders.title, body: t.reminders.body, data: { kind: KIND, url: '/' } },
    trigger: { type: SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL_ID },
  });
}

/**
 * Banners reminders that arrive while the app is open, and opens Home when one is tapped
 * (including the tap that launched the app). Returns the cleanup.
 */
export function listenForReminders() {
  if (!supported) return () => {};

  const open = (notification: Notifications.Notification) => {
    if (notification.request.content.data?.kind !== KIND) return;
    router.navigate('/');
    Notifications.clearLastNotificationResponse();
  };

  const launch = Notifications.getLastNotificationResponse();
  if (launch) open(launch.notification);

  const received = Notifications.addNotificationReceivedListener((notification) => {
    if (notification.request.content.data?.kind !== KIND) return;
    const { title, body } = notification.request.content;
    showBanner({ title: title ?? t.reminders.title, message: body ?? undefined, icon: BookOpen });
  });
  const response = Notifications.addNotificationResponseReceivedListener((event) => open(event.notification));

  return () => {
    received.remove();
    response.remove();
  };
}
