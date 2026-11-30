import { useEffect } from 'react';

import { configureReminders, listenForReminders, loadPrefs, scheduleStoryTime, supported } from '@/lib/notifications/reminders';

/** Keeps the scheduled reminder in step with the saved prefs, and banners it in the foreground. */
export function ReminderSync() {
  useEffect(() => {
    // Web has no reminders: don't open the database there (e.g. on the public /support page).
    if (!supported) return;
    configureReminders();
    const stopListening = listenForReminders();
    loadPrefs()
      .then((prefs) => scheduleStoryTime(prefs))
      .catch(() => {
        // Reminders are a convenience; failing to schedule never blocks the app.
      });
    return stopListening;
  }, []);

  return null;
}
