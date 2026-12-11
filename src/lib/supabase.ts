import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireOptionalNativeModule } from 'expo';
import type * as SecureStoreLib from 'expo-secure-store';
import { AppState } from 'react-native';

import { createSecureSessionStorage } from './secure-session-storage';

// Supabase **Auth only** (prompts/03): never `supabase.from(...)`. Synced data goes through
// api-versewood, which verifies the access token. Set up as in docs.expo.dev/guides/using-supabase:
// the session persists in the keychain/keystore through expo-secure-store (prompts/04), chunked
// because a session can exceed SecureStore's ~2 KB limit. A build without SecureStore (older dev
// builds) falls back to expo-sqlite's localStorage, which the new storage also migrates from once.
// Both values are public by design.

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

// Loaded only when the native module is in this build: importing it otherwise throws.
const SecureStore: typeof SecureStoreLib | null =
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  requireOptionalNativeModule('ExpoSecureStore') ? require('expo-secure-store') : null;

const storage = SecureStore ? createSecureSessionStorage(SecureStore, localStorage) : localStorage;

/** null when this build has no Supabase values (accounts show "not set up"). */
export const supabase: SupabaseClient | null =
  url && publishableKey
    ? createClient(url, publishableKey, {
        auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      })
    : null;

if (supabase) {
  // Refresh tokens only while the app is in the foreground (Supabase startAutoRefresh guidance).
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
