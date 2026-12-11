import type { SQLiteDatabase } from 'expo-sqlite';

import type { AccountLibrary } from '@/schemas';
import { ApiError, type VersewoodApi } from '@/services/api';

import {
  addBookmark,
  getSetting,
  listBookmarks,
  listProgress,
  removeBookmark,
  saveProgress,
  setSetting,
  upsertProgressFromSync,
  type StoryProgress,
} from './repositories';

// Account sync (prompts/03 step 5). The device's SQLite stays the source the UI reads, so the
// app works offline and signed out. When a parent is signed in:
// - progress: per story, the newer `updatedAt` wins (the server applies the same rule);
// - bookmarks: union on the first sync for an account, then the account is authoritative
//   (after this device's queued changes are pushed), so removals on another device stick;
// - changes that can't be pushed are queued in `sync_queue` and retried in order.

const MERGED_USER_KEY = 'sync.mergedUserId';

export type SyncAuth = { accessToken: string; userId: string };

/** The session is no longer valid: the caller signs out. */
export class SyncUnauthorized extends Error {
  override name = 'SyncUnauthorized';
}

type LocalLibrary = { progress: StoryProgress[]; bookmarks: string[] };

export type SyncPlan = {
  progressToSaveLocally: StoryProgress[];
  progressToPush: StoryProgress[];
  bookmarksToAddLocally: string[];
  bookmarksToRemoveLocally: string[];
  bookmarksToPush: string[];
};

/** Pure merge of this device's library with the account's (see rules above). */
export function planSync(local: LocalLibrary, remote: AccountLibrary, firstSyncForAccount: boolean): SyncPlan {
  const remoteProgress = new Map(remote.progress.map((p) => [p.storyId, p]));
  const localProgress = new Map(local.progress.map((p) => [p.storyId, p]));
  const newer = (a: string, b: string) => Date.parse(a) > Date.parse(b);

  const progressToSaveLocally = remote.progress.filter((r) => {
    const l = localProgress.get(r.storyId);
    return !l || newer(r.updatedAt, l.updatedAt);
  });
  const progressToPush = local.progress.filter((l) => {
    const r = remoteProgress.get(l.storyId);
    return !r || newer(l.updatedAt, r.updatedAt);
  });

  const remoteBookmarks = new Set(remote.bookmarks.map((b) => b.storyId));
  const localBookmarks = new Set(local.bookmarks);
  const bookmarksToAddLocally = [...remoteBookmarks].filter((id) => !localBookmarks.has(id));
  const localOnly = [...localBookmarks].filter((id) => !remoteBookmarks.has(id));

  return {
    progressToSaveLocally,
    progressToPush,
    bookmarksToAddLocally,
    bookmarksToRemoveLocally: firstSyncForAccount ? [] : localOnly,
    bookmarksToPush: firstSyncForAccount ? localOnly : [],
  };
}

function rethrowUnauthorized(error: unknown) {
  if (error instanceof ApiError && error.status === 401) throw new SyncUnauthorized();
}

/** Retries queued changes in order. Stops at the first offline/server failure (kept for later). */
export async function flushQueue(db: SQLiteDatabase, api: VersewoodApi, accessToken: string) {
  const items = await db.getAllAsync<{ id: number; kind: string; story_id: string; payload: string | null }>(
    'SELECT id, kind, story_id, payload FROM sync_queue ORDER BY id',
  );
  for (const item of items) {
    try {
      if (item.kind === 'progress' && item.payload) await api.putProgress(accessToken, JSON.parse(item.payload));
      else if (item.kind === 'bookmark-add') await api.putBookmark(accessToken, item.story_id);
      else if (item.kind === 'bookmark-remove') await api.deleteBookmark(accessToken, item.story_id);
    } catch (error) {
      rethrowUnauthorized(error);
      // A 4xx other than 401/429 will never succeed (e.g. a story id the server rejects): drop it.
      const permanent = error instanceof ApiError && error.kind === 'http' && error.status !== undefined && error.status < 500 && error.status !== 429;
      if (!permanent) return false;
    }
    await db.runAsync('DELETE FROM sync_queue WHERE id = ?', item.id);
  }
  return true;
}

async function enqueue(db: SQLiteDatabase, kind: 'progress' | 'bookmark-add' | 'bookmark-remove', storyId: string, payload?: unknown) {
  await db.runAsync(
    'INSERT INTO sync_queue (kind, story_id, payload, created_at) VALUES (?, ?, ?, ?)',
    kind,
    storyId,
    payload === undefined ? null : JSON.stringify(payload),
    new Date().toISOString(),
  );
}

/** Full sync: push queued changes, pull the account, merge both ways. Throws SyncUnauthorized on 401. */
export async function syncNow(db: SQLiteDatabase, api: VersewoodApi, auth: SyncAuth) {
  const flushed = await flushQueue(db, api, auth.accessToken);
  if (!flushed) return { synced: false as const };

  let remote: AccountLibrary;
  try {
    remote = await api.getAccountLibrary(auth.accessToken);
  } catch (error) {
    rethrowUnauthorized(error);
    return { synced: false as const };
  }

  const firstSync = (await getSetting(db, MERGED_USER_KEY)) !== auth.userId;
  const [progress, bookmarks] = await Promise.all([listProgress(db), listBookmarks(db)]);
  const plan = planSync({ progress, bookmarks: bookmarks.map((b) => b.storyId) }, remote, firstSync);

  await db.withTransactionAsync(async () => {
    for (const p of plan.progressToSaveLocally) await upsertProgressFromSync(db, p);
    for (const id of plan.bookmarksToAddLocally) await addBookmark(db, id);
    for (const id of plan.bookmarksToRemoveLocally) await removeBookmark(db, id);
  });

  try {
    for (const p of plan.progressToPush) await api.putProgress(auth.accessToken, p);
    for (const id of plan.bookmarksToPush) await api.putBookmark(auth.accessToken, id);
  } catch (error) {
    rethrowUnauthorized(error);
    return { synced: false as const };
  }

  await setSetting(db, MERGED_USER_KEY, auth.userId);
  return { synced: true as const };
}

/**
 * Saves progress on the device (always) and, when signed in, to the account; a failed push is
 * queued. For the story player (progress saves at scene boundaries).
 */
export async function recordProgress(
  db: SQLiteDatabase,
  api: VersewoodApi,
  progress: Omit<StoryProgress, 'updatedAt'>,
  auth: SyncAuth | null,
) {
  await saveProgress(db, progress);
  if (!auth) return;
  const withTime = { ...progress, updatedAt: new Date().toISOString() };
  try {
    await api.putProgress(auth.accessToken, withTime);
  } catch (error) {
    rethrowUnauthorized(error);
    await enqueue(db, 'progress', progress.storyId, withTime);
  }
}

/** Saves or unsaves a story on the device and, when signed in, on the account (queued on failure). */
export async function setBookmarked(db: SQLiteDatabase, api: VersewoodApi, storyId: string, saved: boolean, auth: SyncAuth | null) {
  if (saved) await addBookmark(db, storyId);
  else await removeBookmark(db, storyId);
  if (!auth) return;
  try {
    if (saved) await api.putBookmark(auth.accessToken, storyId);
    else await api.deleteBookmark(auth.accessToken, storyId);
  } catch (error) {
    rethrowUnauthorized(error);
    await enqueue(db, saved ? 'bookmark-add' : 'bookmark-remove', storyId);
  }
}
