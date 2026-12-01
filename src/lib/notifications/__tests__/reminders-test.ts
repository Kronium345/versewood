import { SchedulableTriggerInputTypes } from 'expo-notifications';

import { t } from '@/strings/en';

import { DEFAULT_PREFS, KIND, cancelStoryTime, permissionState, scheduleStoryTime, type Scheduler } from '../reminders';

function fakeScheduler(existing: { identifier: string; kind?: string }[] = []) {
  const scheduled = existing.map(({ identifier, kind }) => ({ identifier, content: { data: kind ? { kind } : {} } }));
  const scheduler: Scheduler & { scheduled: typeof scheduled; requests: unknown[] } = {
    scheduled,
    requests: [],
    getAllScheduledNotificationsAsync: async () => [...scheduled],
    cancelScheduledNotificationAsync: async (id) => {
      const index = scheduled.findIndex((s) => s.identifier === id);
      if (index >= 0) scheduled.splice(index, 1);
    },
    scheduleNotificationAsync: async (request) => {
      scheduler.requests.push(request);
      return 'new-id';
    },
  };
  return scheduler;
}

const granted = async () => 'granted' as const;
const denied = async () => 'denied' as const;

test('cancels only Versewood reminders, leaving other notifications alone', async () => {
  const scheduler = fakeScheduler([
    { identifier: 'ours', kind: KIND },
    { identifier: 'other-app-feature', kind: 'something-else' },
  ]);
  await cancelStoryTime(scheduler);
  expect(scheduler.scheduled.map((s) => s.identifier)).toEqual(['other-app-feature']);
});

test('off schedules nothing (and clears an old reminder)', async () => {
  const scheduler = fakeScheduler([{ identifier: 'old', kind: KIND }]);
  await scheduleStoryTime({ ...DEFAULT_PREFS, enabled: false }, { scheduler, permission: granted });
  expect(scheduler.requests).toEqual([]);
  expect(scheduler.scheduled).toEqual([]);
});

test('denied permission schedules nothing', async () => {
  const scheduler = fakeScheduler();
  await scheduleStoryTime({ enabled: true, hour: 19, minute: 30 }, { scheduler, permission: denied });
  expect(scheduler.requests).toEqual([]);
});

test('on + granted schedules exactly one daily reminder with calm copy', async () => {
  const scheduler = fakeScheduler([{ identifier: 'old', kind: KIND }]);
  await scheduleStoryTime({ enabled: true, hour: 19, minute: 30 }, { scheduler, permission: granted });
  expect(scheduler.scheduled).toEqual([]);
  expect(scheduler.requests).toEqual([
    {
      content: { title: t.reminders.title, body: t.reminders.body, data: { kind: KIND, url: '/' } },
      trigger: { type: SchedulableTriggerInputTypes.DAILY, hour: 19, minute: 30, channelId: 'story-time' },
    },
  ]);
});

test('an out-of-range time falls back to the default', async () => {
  const scheduler = fakeScheduler();
  await scheduleStoryTime({ enabled: true, hour: 27, minute: -5 }, { scheduler, permission: granted });
  expect(scheduler.requests[0]).toMatchObject({ trigger: { hour: DEFAULT_PREFS.hour, minute: DEFAULT_PREFS.minute } });
});

test('reminder copy never uses pressure or streak language', () => {
  expect(`${t.reminders.title} ${t.reminders.body}`).not.toMatch(/streak|don't miss|hurry|last chance|lose/i);
});

describe('permissionState', () => {
  test('Android 13+ "denied but can ask again" means not asked yet', async () => {
    await expect(permissionState(async () => ({ status: 'denied', canAskAgain: true }))).resolves.toBe('undetermined');
  });

  test('denied with no way to ask again is really turned off', async () => {
    await expect(permissionState(async () => ({ status: 'denied', canAskAgain: false }))).resolves.toBe('denied');
  });
});
