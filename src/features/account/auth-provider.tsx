import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';

export type AuthStatus = 'unavailable' | 'loading' | 'signed-out' | 'signed-in';

type AuthState = {
  status: AuthStatus;
  email: string | null;
  /** Supabase user id: only used to know which account local data was merged with. */
  userId: string | null;
  /** The current access token for api-versewood `/v1/me/*` and `/v1/account` (step 5). */
  accessToken: string | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  status: 'unavailable',
  email: null,
  userId: null,
  accessToken: null,
  signOut: async () => {},
});

/** Optional parent account state from Supabase Auth (native only; `unavailable` on web or without keys). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => active && setSession(data.session))
      .catch(() => active && setSession(null));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const status: AuthStatus = !supabase ? 'unavailable' : session === undefined ? 'loading' : session ? 'signed-in' : 'signed-out';

  const value: AuthState = {
    status,
    email: session?.user.email ?? null,
    userId: session?.user.id ?? null,
    accessToken: session?.access_token ?? null,
    signOut: async () => {
      // Local sign-out always succeeds, even offline; the server session simply expires.
      await supabase?.auth.signOut({ scope: 'local' });
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
