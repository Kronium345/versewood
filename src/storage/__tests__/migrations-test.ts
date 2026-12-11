import { MIGRATIONS, migrate, type Migration, type MigrationDb } from '../migrations';

/** Records statements and emulates user_version + transaction rollback. */
function fakeDb(startVersion = 0, failOn?: string) {
  let version = startVersion;
  const log: string[] = [];
  const db: MigrationDb = {
    async getFirstAsync<T>(source: string) {
      if (source === 'PRAGMA user_version') return { user_version: version } as T;
      return null;
    },
    async execAsync(source: string) {
      if (failOn && source.includes(failOn)) throw new Error('boom');
      const match = /PRAGMA user_version = (\d+)/.exec(source);
      if (match) version = Number(match[1]);
      log.push(source.trim().split('\n')[0]);
    },
    async withTransactionAsync(task) {
      const before = version;
      try {
        await task();
      } catch (error) {
        version = before; // rollback
        throw error;
      }
    },
  };
  return { db, log, version: () => version };
}

test('a fresh database runs every migration and ends at the latest version', async () => {
  const fake = fakeDb();
  await expect(migrate(fake.db)).resolves.toBe(2);
  expect(fake.version()).toBe(2);
  expect(fake.log[0]).toBe('CREATE TABLE local_profiles (');
});

test('migration 1 creates the six tables and the anonymous profile', () => {
  const sql = MIGRATIONS[0].sql;
  for (const table of ['local_profiles', 'story_progress', 'bookmarks', 'settings', 'downloads', 'downloaded_assets']) {
    expect(sql).toContain(`CREATE TABLE ${table} (`);
  }
  expect(sql).toContain("VALUES ('local', NULL, 'explore')");
  // No birth dates or device identifiers (AGENTS.md Children's privacy).
  expect(sql).not.toMatch(/birth|device_id/i);
});

test('re-running on an up-to-date database does nothing', async () => {
  const fake = fakeDb(2);
  await migrate(fake.db);
  expect(fake.log).toEqual([]);
});

test('applies only newer migrations, in order', async () => {
  const fake = fakeDb(1);
  const list: Migration[] = [{ version: 1, sql: 'SELECT 1;' }, { version: 3, sql: 'SELECT 3;' }, { version: 2, sql: 'SELECT 2;' }];
  await expect(migrate(fake.db, list)).resolves.toBe(3);
  expect(fake.log).toEqual(['SELECT 2;', 'PRAGMA user_version = 2', 'SELECT 3;', 'PRAGMA user_version = 3']);
});

test('a failing migration rolls back and leaves the version unchanged', async () => {
  const fake = fakeDb(2, 'BROKEN');
  const extra: Migration[] = [...MIGRATIONS, { version: 3, sql: 'BROKEN;' }];
  await expect(migrate(fake.db, extra)).rejects.toThrow('boom');
  expect(fake.version()).toBe(2);
});

test('migration 2 adds the sync queue with no child data', () => {
  const sql = MIGRATIONS.find((m) => m.version === 2)!.sql;
  expect(sql).toContain('CREATE TABLE sync_queue (');
  expect(sql).not.toMatch(/name|email|birth|device_id/i);
});
