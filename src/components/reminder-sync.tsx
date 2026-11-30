import { useEffect } from 'react';

import { configureReminders, listenForReminders, loadPrefs, scheduleStoryTime } from '@/lib/notifications/reminders';

/** Keeps the scheduled reminder in step with the saved prefs, and banners it in the foreground. */
export function ReminderSync() {
  useEffect(() => {
    configureReminders();
    return listenForReminders();
  }, []);

  useEffect(() => {
    loadPrefs()
      .then((prefs) => scheduleStoryTime(prefs))
      .catch(() => {
        // Reminders are a convenience; failing to schedule never blocks the app.
      });
  }, []);

  return null;
}
