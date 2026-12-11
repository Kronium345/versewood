import { CHUNK_SIZE, createSecureSessionStorage, type LegacyStorage, type SecureStoreLike } from '../secure-session-storage';

function fakeStore() {
  const data = new Map<string, string>();
  const store: SecureStoreLike = {
    getItemAsync: async (k) => {
      if (!/^[A-Za-z0-9._-]+$/.test(k)) throw new Error(`invalid key ${k}`);
      return data.get(k) ?? null;
    },
    setItemAsync: async (k, v) => {
      if (v.length > 2048) throw new Error('value too large for SecureStore');
      data.set(k, v);
    },
    deleteItemAsync: async (k) => void data.delete(k),
  };
  return { store, data };
}

function fakeLegacy(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const legacy: LegacyStorage = { getItem: (k) => data.get(k) ?? null, removeItem: (k) => void data.delete(k) };
  return { legacy, data };
}

const KEY = 'sb-xilcphliytenmbsucnzl-auth-token';

test('round-trips a session larger than one SecureStore value', async () => {
  const { store, data } = fakeStore();
  const storage = createSecureSessionStorage(store);
  const session = JSON.stringify({ access_token: 'a'.repeat(3000), refresh_token: 'r'.repeat(200) });
  await storage.setItem(KEY, session);
  expect(await storage.getItem(KEY)).toBe(session);
  expect(Number(data.get(`${KEY}.n`))).toBe(Math.ceil(session.length / CHUNK_SIZE));
});

test('a shorter value removes the old extra chunks', async () => {
  const { store, data } = fakeStore();
  const storage = createSecureSessionStorage(store);
  await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 3));
  await storage.setItem(KEY, 'short');
  expect(await storage.getItem(KEY)).toBe('short');
  expect(data.has(`${KEY}.1`)).toBe(false);
  expect(data.has(`${KEY}.2`)).toBe(false);
});

test('removeItem clears every chunk', async () => {
  const { store, data } = fakeStore();
  const storage = createSecureSessionStorage(store);
  await storage.setItem(KEY, 'y'.repeat(CHUNK_SIZE * 2 + 5));
  await storage.removeItem(KEY);
  expect(await storage.getItem(KEY)).toBeNull();
  expect(data.size).toBe(0);
});

test('a missing chunk reads as signed out, not a corrupt session', async () => {
  const { store, data } = fakeStore();
  const storage = createSecureSessionStorage(store);
  await storage.setItem(KEY, 'z'.repeat(CHUNK_SIZE * 2));
  data.delete(`${KEY}.1`);
  expect(await storage.getItem(KEY)).toBeNull();
});

test('moves a session from the old localStorage once, then removes it there', async () => {
  const { store } = fakeStore();
  const { legacy, data: legacyData } = fakeLegacy({ [KEY]: '{"access_token":"old"}' });
  const storage = createSecureSessionStorage(store, legacy);
  expect(await storage.getItem(KEY)).toBe('{"access_token":"old"}');
  expect(legacyData.has(KEY)).toBe(false);
  // Now served from SecureStore.
  expect(await createSecureSessionStorage(store).getItem(KEY)).toBe('{"access_token":"old"}');
});

test('keys with characters SecureStore rejects are made safe', async () => {
  const { store } = fakeStore();
  const storage = createSecureSessionStorage(store);
  await storage.setItem('sb:weird/key', 'v');
  expect(await storage.getItem('sb:weird/key')).toBe('v');
});
