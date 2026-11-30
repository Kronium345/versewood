import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrations';

const DATABASE_NAME = 'versewood.db';

let opening: Promise<SQLiteDatabase> | null = null;

/**
 * The app's one database, opened and migrated on first use. Opened lazily on the client
 * (from React Query), never during the web server render, where SQLite isn't available.
 * A failed open is forgotten so the next call retries.
 */
export function getDb(): Promise<SQLiteDatabase> {
  opening ??= (async () => {
    const db = await openDatabaseAsync(DATABASE_NAME);
    // Connection settings: outside any transaction (journal_mode can't change inside one).
    await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await migrate(db);
    return db;
  })().catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}
