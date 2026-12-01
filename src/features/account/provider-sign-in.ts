import { supabase } from '@/lib/supabase';
import { t } from '@/strings/en';

/** Thrown when the person closes the Apple/Google sheet: not an error to show. */
export class SignInCancelled extends Error {
  override name = 'SignInCancelled';
}

/**
 * Exchanges a native Apple/Google ID token for a Supabase session (the oq-agile-athletes
 * flow, with Supabase in place of oq's own backend). AuthProvider picks the session up.
 */
export async function signInWithProviderToken(provider: 'apple' | 'google', token: string, nonce?: string) {
  if (!supabase) throw new Error(t.account.notConfigured);
  const { error } = await supabase.auth.signInWithIdToken({ provider, token, nonce });
  if (error) throw error;
}
