// Versioned, transactional SQLite migrations (AGENTS.md "Engine and local data").
// Append new migrations; never edit one that has shipped. `PRAGMA user_version` records
// the last applied version, inside the same transaction as the migration itself.

/** The slice of expo-sqlite's SQLiteDatabase the runner needs (a fake in tests). */
export type MigrationDb = {
  getFirstAsync<T>(source: string): Promise<T | null>;
  execAsync(source: string): Promise<void>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export type Migration = { version: number; sql: string };

export const LOCAL_PROFILE_ID = 'local';

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    sql: `
CREATE TABLE local_profiles (
  id TEXT PRIMARY KEY NOT NULL,
  display_label TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('discover', 'explore', 'reflect'))
);
CREATE TABLE story_progress (
  profile_id TEXT NOT NULL REFERENCES local_profiles (id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,
  content_version INTEGER NOT NULL,
  scene_id TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (profile_id, story_id)
);
CREATE TABLE bookmarks (
  profile_id TEXT NOT NULL REFERENCES local_profiles (id) ON DELETE CASCADE,
  story_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (profile_id, story_id)
);
CREATE TABLE settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
CREATE TABLE downloads (
  story_id TEXT PRIMARY KEY NOT NULL,
  content_version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'downloading', 'ready', 'failed')),
  manifest_path TEXT,
  bytes INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE downloaded_assets (
  hash TEXT PRIMARY KEY NOT NULL,
  path TEXT NOT NULL,
  bytes INTEGER NOT NULL
);
INSERT INTO local_profiles (id, display_label, mode) VALUES ('${LOCAL_PROFILE_ID}', NULL, 'explore');
`,
  },
  {
    // prompts/03 step 5: account changes that couldn't reach api-versewood yet (offline or a
    // failed push), retried in order. Only story ids and progress; nothing about the child.
    version: 2,
    sql: `
CREATE TABLE sync_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('progress', 'bookmark-add', 'bookmark-remove')),
  story_id TEXT NOT NULL,
  payload TEXT,
  created_at TEXT NOT NULL
);
`,
  },
];

export async function currentVersion(db: MigrationDb): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/**
 * Applies every migration newer than the database, each in its own transaction. A failing
 * migration rolls back and leaves `user_version` at the last good version, then rethrows.
 */
export async function migrate(db: MigrationDb, migrations: Migration[] = MIGRATIONS): Promise<number> {
  let version = await currentVersion(db);
  const pending = [...migrations].sort((a, b) => a.version - b.version).filter((m) => m.version > version);
  for (const migration of pending) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);
      // PRAGMA takes no bound parameters; the version is a number from this file.
      await db.execAsync(`PRAGMA user_version = ${Math.trunc(migration.version)}`);
    });
    version = migration.version;
  }
  return version;
}
