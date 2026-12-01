import type { SupabaseClient } from '@supabase/supabase-js';

// Accounts are native only (prompts/03). The web build (public /support and /delete-account
// pages) renders on the server, where expo-sqlite's localStorage isn't available.
export const supabase: SupabaseClient | null = null;
