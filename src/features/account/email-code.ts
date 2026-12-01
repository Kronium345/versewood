import type { AuthError, SupabaseClient } from '@supabase/supabase-js';

import { t } from '@/strings/en';

// Passwordless email sign-in: Supabase emails a 6-digit code (the project's email template
// must include {{ .Token }}), then verifyOtp exchanges it for a session.

export const CODE_LENGTH = 6;
export const RESEND_SECONDS = 60; // Supabase allows one code per address per 60 s by default

export function normalizeEmail(input: string) {
  return input.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export function normalizeCode(input: string) {
  return input.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

/** A safe, specific message for an Auth failure (never Supabase's raw text). */
export function authErrorMessage(error: unknown): string {
  const e = error as Partial<AuthError> & { message?: string; name?: string };
  const code = e?.code ?? '';
  if (e?.status === 429 || /rate_limit/.test(code)) return t.account.errors.rateLimited;
  if (code === 'otp_expired' || code === 'invalid_credentials' || /token/i.test(code)) return t.account.errors.invalidCode;
  if (e?.name === 'AuthRetryableFetchError' || /network|fetch/i.test(e?.message ?? '')) return t.account.errors.offline;
  return t.account.errors.generic;
}

export async function sendCode(client: SupabaseClient, rawEmail: string) {
  const email = normalizeEmail(rawEmail);
  const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
  return email;
}

export async function verifyCode(client: SupabaseClient, email: string, rawCode: string) {
  const { error } = await client.auth.verifyOtp({ email, token: normalizeCode(rawCode), type: 'email' });
  if (error) throw error;
}
