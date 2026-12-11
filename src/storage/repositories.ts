import type { SQLiteDatabase } from 'expo-sqlite';

import type { Mode } from '@/schemas';

import { LOCAL_PROFILE_ID } from './migrations';

// Plain functions over the database. Values are always bound parameters, never concatenated.
// Nothing here leaves the device (AGENTS.md Children's privacy).

export type LocalProfile = { id: string; displayLabel: string | null; mode: Mode };
export type StoryProgress = {
  storyId: string;
  contentVersion: number;
  sceneId: string;
  completed: boolean;
  updatedAt: string;
};
export type Bookmark = { storyId: string; createdAt: string };

export async function getLocalProfile(db: SQLiteDatabase): Promise<LocalProfile> {
  const row = await db.getFirstAsync<{ id: string; display_label: string | null; mode: Mode }>(
    'SELECT id, display_label, mode FROM local_profiles WHERE id = ?',
    LOCAL_PROFILE_ID,
  );
  if (!row) throw new Error('The local profile is missing');
  return { id: row.id, displayLabel: row.display_label, mode: row.mode };
}

export async function listProgress(db: SQLiteDatabase, profileId = LOCAL_PROFILE_ID): Promise<StoryProgress[]> {
  const rows = await db.getAllAsync<{
    story_id: string;
    content_version: number;
    scene_id: string;
    completed: number;
    updated_at: string;
  }>(
    'SELECT story_id, content_version, scene_id, completed, updated_at FROM story_progress WHERE profile_id = ? ORDER BY updated_at DESC',
    profileId,
  );
  return rows.map((row) => ({
    storyId: row.story_id,
    contentVersion: row.content_version,
    sceneId: row.scene_id,
    completed: row.completed === 1,
    updatedAt: row.updated_at,
  }));
}

/** Saved at scene boundaries by the player. */
export async function saveProgress(
  db: SQLiteDatabase,
  progress: Omit<StoryProgress, 'updatedAt'>,
  profileId = LOCAL_PROFILE_ID,
) {
  await db.runAsync(
    `INSERT INTO story_progress (profile_id, story_id, content_version, scene_id, completed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (profile_id, story_id) DO UPDATE SET
       content_version = excluded.content_version, scene_id = excluded.scene_id,
       completed = excluded.completed, updated_at = excluded.updated_at`,
    profileId,
    progress.storyId,
    progress.contentVersion,
    progress.sceneId,
    progress.completed ? 1 : 0,
    new Date().toISOString(),
  );
}

/** Saves progress pulled from the account, keeping its own updatedAt (newer-wins merge). */
export async function upsertProgressFromSync(db: SQLiteDatabase, progress: StoryProgress, profileId = LOCAL_PROFILE_ID) {
  await db.runAsync(
    `INSERT INTO story_progress (profile_id, story_id, content_version, scene_id, completed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (profile_id, story_id) DO UPDATE SET
       content_version = excluded.content_version, scene_id = excluded.scene_id,
       completed = excluded.completed, updated_at = excluded.updated_at
     WHERE story_progress.updated_at < excluded.updated_at`,
    profileId,
    progress.storyId,
    progress.contentVersion,
    progress.sceneId,
    progress.completed ? 1 : 0,
    progress.updatedAt,
  );
}

export async function listBookmarks(db: SQLiteDatabase, profileId = LOCAL_PROFILE_ID): Promise<Bookmark[]> {
  const rows = await db.getAllAsync<{ story_id: string; created_at: string }>(
    'SELECT story_id, created_at FROM bookmarks WHERE profile_id = ? ORDER BY created_at DESC',
    profileId,
  );
  return rows.map((row) => ({ storyId: row.story_id, createdAt: row.created_at }));
}

export async function addBookmark(db: SQLiteDatabase, storyId: string, profileId = LOCAL_PROFILE_ID) {
  await db.runAsync(
    'INSERT OR IGNORE INTO bookmarks (profile_id, story_id, created_at) VALUES (?, ?, ?)',
    profileId,
    storyId,
    new Date().toISOString(),
  );
}

export async function removeBookmark(db: SQLiteDatabase, storyId: string, profileId = LOCAL_PROFILE_ID) {
  await db.runAsync('DELETE FROM bookmarks WHERE profile_id = ? AND story_id = ?', profileId, storyId);
}

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

/** Wipes everything this device stored and restores the anonymous local profile. */
export async function resetLocalData(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
DELETE FROM story_progress;
DELETE FROM bookmarks;
DELETE FROM settings;
DELETE FROM downloads;
DELETE FROM downloaded_assets;
DELETE FROM sync_queue;
DELETE FROM local_profiles;
`);
    await db.runAsync("INSERT INTO local_profiles (id, display_label, mode) VALUES (?, NULL, 'explore')", LOCAL_PROFILE_ID);
  });
}
