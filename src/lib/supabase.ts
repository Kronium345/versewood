import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// Supabase **Auth only** (prompts/03): never `supabase.from(...)`. Synced data goes through
// api-versewood, which verifies the access token. Set up as in docs.expo.dev/guides/using-supabase:
// the session persists in expo-sqlite's localStorage. Both values are public by design.

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** null when this build has no Supabase values (accounts show "not set up"). */
export const supabase: SupabaseClient | null =
  url && publishableKey
    ? createClient(url, publishableKey, {
        auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      })
    : null;

if (supabase) {
  // Refresh tokens only while the app is in the foreground (Supabase startAutoRefresh guidance).
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
