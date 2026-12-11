// Supabase session storage backed by the device keychain/keystore (expo-secure-store), not
// the unencrypted localStorage (prompts/04). SecureStore values are limited to about 2 KB and a
// Supabase session can be larger, so each value is split into chunks:
//   `<key>.n` = number of chunks, `<key>.0` … `<key>.(n-1)` = the pieces.
// A session left in localStorage by an older build is moved here once, then removed.

export type SecureStoreLike = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};

export type LegacyStorage = {
  getItem(key: string): string | null;
  removeItem(key: string): void;
};

/** Well under SecureStore's ~2048-byte limit, leaving room for multi-byte characters. */
export const CHUNK_SIZE = 1800;

/** SecureStore keys may only contain letters, digits, ".", "-" and "_". */
function safeKey(key: string) {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

export function createSecureSessionStorage(store: SecureStoreLike, legacy?: LegacyStorage | null) {
  async function readChunks(key: string): Promise<string | null> {
    const count = Number(await store.getItemAsync(`${key}.n`));
    if (!Number.isInteger(count) || count <= 0) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i++) {
      const part = await store.getItemAsync(`${key}.${i}`);
      if (part === null) return null; // incomplete write: treat as signed out
      parts.push(part);
    }
    return parts.join('');
  }

  async function removeChunks(key: string, from = 0) {
    const count = Number(await store.getItemAsync(`${key}.n`)) || 0;
    for (let i = from; i < count; i++) await store.deleteItemAsync(`${key}.${i}`);
  }

  async function setItem(rawKey: string, value: string) {
    const key = safeKey(rawKey);
    const parts: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) parts.push(value.slice(i, i + CHUNK_SIZE));
    if (parts.length === 0) parts.push('');
    const previous = Number(await store.getItemAsync(`${key}.n`)) || 0;
    for (let i = 0; i < parts.length; i++) await store.setItemAsync(`${key}.${i}`, parts[i]);
    await store.setItemAsync(`${key}.n`, String(parts.length));
    for (let i = parts.length; i < previous; i++) await store.deleteItemAsync(`${key}.${i}`);
  }

  return {
    async getItem(rawKey: string): Promise<string | null> {
      const key = safeKey(rawKey);
      const value = await readChunks(key);
      if (value !== null) return value;
      // One-time move from the old unencrypted storage.
      const old = legacy?.getItem(rawKey) ?? null;
      if (old === null) return null;
      await setItem(rawKey, old);
      legacy?.removeItem(rawKey);
      return old;
    },
    setItem,
    async removeItem(rawKey: string) {
      const key = safeKey(rawKey);
      await removeChunks(key);
      await store.deleteItemAsync(`${key}.n`);
      legacy?.removeItem(rawKey);
    },
  };
}
