import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/account/auth-provider';
import { api } from '@/services/api';
import { getDb } from '@/storage/db';
import { localKeys } from '@/storage/queries';
import { SyncUnauthorized, syncNow } from '@/storage/sync';
import { t } from '@/strings/en';

const MIN_INTERVAL_MS = 5 * 60_000;

/**
 * Syncs the signed-in parent's progress and saved stories (prompts/03 step 5): right after
 * sign-in, then when the app returns to the foreground (at most every 5 minutes). Failures are
 * quiet (the queue retries later); an invalid session signs out.
 */
export function AccountSync() {
  const { status, accessToken, userId, signOut } = useAuth();
  const queryClient = useQueryClient();
  const lastRun = useRef(0);
  const running = useRef(false);

  useEffect(() => {
    if (status !== 'signed-in' || !accessToken || !userId) return;
    const auth = { accessToken, userId };

    const run = async (force: boolean) => {
      if (running.current || (!force && Date.now() - lastRun.current < MIN_INTERVAL_MS)) return;
      running.current = true;
      lastRun.current = Date.now();
      try {
        const result = await syncNow(await getDb(), api, auth);
        if (result.synced) await queryClient.invalidateQueries({ queryKey: localKeys.library });
      } catch (error) {
        if (error instanceof SyncUnauthorized) {
          await signOut();
          toast.info(t.account.sessionExpired);
        }
        // Anything else (offline, server down) waits for the next foreground.
      } finally {
        running.current = false;
      }
    };

    run(true);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') run(false);
    });
    return () => subscription.remove();
  }, [status, accessToken, userId, signOut, queryClient]);

  return null;
}
