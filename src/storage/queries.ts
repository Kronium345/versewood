import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  loadPrefs,
  permissionState,
  requestPermission,
  savePrefs,
  scheduleStoryTime,
  cancelStoryTime,
  type StoryTimePrefs,
} from '@/lib/notifications/reminders';

import { getDb } from './db';
import { listBookmarks, listProgress, resetLocalData } from './repositories';

// Local reads go through React Query too: it runs only on the client (never in the web
// server render), dedupes, and lets a reset refresh every screen at once.

export const localKeys = {
  all: ['local'] as const,
  library: ['local', 'library'] as const,
  storyTime: ['local', 'story-time'] as const,
};

export function useLibrary() {
  return useQuery({
    queryKey: localKeys.library,
    queryFn: async () => {
      const db = await getDb();
      const [bookmarks, progress] = await Promise.all([listBookmarks(db), listProgress(db)]);
      return { bookmarks, progress };
    },
    retry: false,
    staleTime: Infinity,
  });
}

export function useResetLocalData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await resetLocalData(await getDb());
      // The reminder pref was just wiped, so its scheduled notification goes too.
      await cancelStoryTime();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: localKeys.all }),
  });
}

/** Saved story time prefs plus the current notification permission. */
export function useStoryTime() {
  return useQuery({
    queryKey: localKeys.storyTime,
    queryFn: async () => ({ prefs: await loadPrefs(), permission: await permissionState() }),
    retry: false,
  });
}

/**
 * Saves new prefs and reschedules. Turning the reminder on asks for permission first;
 * if it's refused the reminder stays off and the screen shows the "turned off" row.
 */
export function useUpdateStoryTime() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (next: StoryTimePrefs) => {
      const prefs = next.enabled && !(await requestPermission()) ? { ...next, enabled: false } : next;
      await savePrefs(prefs);
      await scheduleStoryTime(prefs);
      return prefs;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: localKeys.storyTime }),
  });
}
