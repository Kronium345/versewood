import type { SQLiteDatabase } from 'expo-sqlite';

import { ApiError, type VersewoodApi } from '@/services/api';

import { flushQueue, planSync, recordProgress, setBookmarked, SyncUnauthorized } from '../sync';

const p = (storyId: string, updatedAt: string, sceneId = 's1') => ({
  storyId,
  contentVersion: 1,
  sceneId,
  completed: false,
  updatedAt,
});
const b = (storyId: string) => ({ storyId, createdAt: '2026-12-01T00:00:00.000Z' });

describe('planSync', () => {
  test('progress: the newer updatedAt wins in each direction', () => {
    const plan = planSync(
      { progress: [p('a', '2026-12-02T00:00:00Z', 'local'), p('b', '2026-12-01T00:00:00Z', 'local'), p('c', '2026-12-01T00:00:00Z')], bookmarks: [] },
      { progress: [p('a', '2026-12-01T00:00:00Z', 'remote'), p('b', '2026-12-03T00:00:00Z', 'remote'), p('d', '2026-12-01T00:00:00Z')], bookmarks: [] },
      false,
    );
    expect(plan.progressToSaveLocally.map((x) => x.storyId).sort()).toEqual(['b', 'd']);
    expect(plan.progressToPush.map((x) => x.storyId).sort()).toEqual(['a', 'c']);
  });

  test('equal timestamps move nothing', () => {
    const plan = planSync(
      { progress: [p('a', '2026-12-01T00:00:00Z')], bookmarks: [] },
      { progress: [p('a', '2026-12-01T00:00:00Z')], bookmarks: [] },
      false,
    );
    expect(plan.progressToSaveLocally).toEqual([]);
    expect(plan.progressToPush).toEqual([]);
  });

  test('first sync for an account: bookmarks are a union (nothing removed)', () => {
    const plan = planSync({ progress: [], bookmarks: ['local-only', 'both'] }, { progress: [], bookmarks: [b('both'), b('remote-only')] }, true);
    expect(plan.bookmarksToAddLocally).toEqual(['remote-only']);
    expect(plan.bookmarksToPush).toEqual(['local-only']);
    expect(plan.bookmarksToRemoveLocally).toEqual([]);
  });

  test('later syncs: the account is authoritative, so a removal on another device sticks', () => {
    const plan = planSync({ progress: [], bookmarks: ['removed-elsewhere', 'both'] }, { progress: [], bookmarks: [b('both'), b('added-elsewhere')] }, false);
    expect(plan.bookmarksToAddLocally).toEqual(['added-elsewhere']);
    expect(plan.bookmarksToRemoveLocally).toEqual(['removed-elsewhere']);
    expect(plan.bookmarksToPush).toEqual([]);
  });
});

/** Minimal fake: records writes and serves sync_queue rows. */
function fakeDb(queue: { id: number; kind: string; story_id: string; payload: string | null }[] = []) {
  const writes: { sql: string; args: unknown[] }[] = [];
  const db = {
    runAsync: async (sql: string, ...args: unknown[]) => {
      writes.push({ sql, args });
      if (sql.startsWith('DELETE FROM sync_queue')) queue.splice(queue.findIndex((q) => q.id === args[0]), 1);
      return { changes: 1, lastInsertRowId: 1 };
    },
    getAllAsync: async () => [...queue],
  } as unknown as SQLiteDatabase;
  return { db, writes, queue };
}

function fakeApi(overrides: Partial<VersewoodApi> = {}) {
  return {
    putProgress: jest.fn().mockResolvedValue({ saved: true }),
    putBookmark: jest.fn().mockResolvedValue(undefined),
    deleteBookmark: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as VersewoodApi & { putProgress: jest.Mock; putBookmark: jest.Mock; deleteBookmark: jest.Mock };
}

const auth = { accessToken: 'tok', userId: 'user-1' };
const offline = () => new ApiError({ kind: 'network', message: 'offline' });
const unauthorized = () => new ApiError({ kind: 'http', status: 401, code: 'UNAUTHENTICATED', message: 'x' });

describe('writes while signed in', () => {
  test('progress saves locally and pushes to the account', async () => {
    const { db, writes } = fakeDb();
    const api = fakeApi();
    await recordProgress(db, api, { storyId: 'a', contentVersion: 1, sceneId: 's2', completed: false }, auth);
    expect(writes[0].sql).toMatch(/INSERT INTO story_progress/);
    expect(api.putProgress).toHaveBeenCalledWith('tok', expect.objectContaining({ storyId: 'a', sceneId: 's2' }));
    expect(writes.some((w) => w.sql.includes('sync_queue'))).toBe(false);
  });

  test('offline: the change is queued, the local save still happens', async () => {
    const { db, writes } = fakeDb();
    const api = fakeApi({ putBookmark: jest.fn().mockRejectedValue(offline()) });
    await setBookmarked(db, api, 'a', true, auth);
    expect(writes[0].sql).toMatch(/INSERT OR IGNORE INTO bookmarks/);
    expect(writes[1].sql).toMatch(/INSERT INTO sync_queue/);
    expect(writes[1].args.slice(0, 2)).toEqual(['bookmark-add', 'a']);
  });

  test('signed out: only the device is updated', async () => {
    const { db, writes } = fakeDb();
    const api = fakeApi();
    await setBookmarked(db, api, 'a', false, null);
    expect(writes).toHaveLength(1);
    expect(api.deleteBookmark).not.toHaveBeenCalled();
  });

  test('an invalid session raises SyncUnauthorized (the caller signs out)', async () => {
    const { db } = fakeDb();
    const api = fakeApi({ putProgress: jest.fn().mockRejectedValue(unauthorized()) });
    await expect(recordProgress(db, api, { storyId: 'a', contentVersion: 1, sceneId: 's', completed: true }, auth)).rejects.toBeInstanceOf(
      SyncUnauthorized,
    );
  });
});

describe('flushQueue', () => {
  const item = (id: number, kind: string, storyId: string, payload: unknown = null) => ({
    id,
    kind,
    story_id: storyId,
    payload: payload === null ? null : JSON.stringify(payload),
  });

  test('replays queued changes in order and clears them', async () => {
    const { db, queue } = fakeDb([item(1, 'bookmark-add', 'a'), item(2, 'progress', 'b', p('b', '2026-12-01T00:00:00Z')), item(3, 'bookmark-remove', 'c')]);
    const api = fakeApi();
    await expect(flushQueue(db, api, 'tok')).resolves.toBe(true);
    expect(api.putBookmark).toHaveBeenCalledWith('tok', 'a');
    expect(api.putProgress).toHaveBeenCalledWith('tok', expect.objectContaining({ storyId: 'b' }));
    expect(api.deleteBookmark).toHaveBeenCalledWith('tok', 'c');
    expect(queue).toEqual([]);
  });

  test('stops at the first offline failure and keeps the rest for later', async () => {
    const { db, queue } = fakeDb([item(1, 'bookmark-add', 'a'), item(2, 'bookmark-add', 'b')]);
    const api = fakeApi({ putBookmark: jest.fn().mockRejectedValue(offline()) });
    await expect(flushQueue(db, api, 'tok')).resolves.toBe(false);
    expect(queue.map((q) => q.id)).toEqual([1, 2]);
  });

  test('drops a change the server permanently rejects (400) and carries on', async () => {
    const { db, queue } = fakeDb([item(1, 'bookmark-add', 'bad'), item(2, 'bookmark-add', 'good')]);
    const api = fakeApi({
      putBookmark: jest
        .fn()
        .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 400, code: 'BAD_REQUEST', message: 'x' }))
        .mockResolvedValueOnce(undefined),
    });
    await expect(flushQueue(db, api, 'tok')).resolves.toBe(true);
    expect(queue).toEqual([]);
  });

  test('a 401 stops with SyncUnauthorized and keeps the queue', async () => {
    const { db, queue } = fakeDb([item(1, 'bookmark-add', 'a')]);
    const api = fakeApi({ putBookmark: jest.fn().mockRejectedValue(unauthorized()) });
    await expect(flushQueue(db, api, 'tok')).rejects.toBeInstanceOf(SyncUnauthorized);
    expect(queue).toHaveLength(1);
  });
});
