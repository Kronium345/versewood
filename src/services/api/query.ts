import { QueryClient, useQuery } from '@tanstack/react-query';

import { api } from './config';
import { ApiError } from './errors';

const MAX_DELAY_MS = 30_000;

/**
 * AGENTS.md retry rules: never retry 4xx except a bounded 429 (honoring Retry-After);
 * network failures, timeouts and 502/503 get two more tries with backoff.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.kind === 'invalid-response') return false;
  if (error.kind === 'network' || error.kind === 'timeout') return failureCount < 2;
  if (error.status === 429) return failureCount < 2;
  if (error.status === 502 || error.status === 503) return failureCount < 2;
  return false;
}

export function retryDelay(failureCount: number, error: unknown): number {
  if (error instanceof ApiError && error.retryAfterMs !== undefined) return Math.min(error.retryAfterMs, MAX_DELAY_MS);
  return Math.min(1000 * 2 ** failureCount, MAX_DELAY_MS);
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, retryDelay, staleTime: 60_000 },
    },
  });
}

export const queryKeys = {
  stories: ['stories'] as const,
  story: (storyId: string) => ['story', storyId] as const,
  translations: ['translations'] as const,
  // Scripture is never persisted and not reused across views (gcTime 0 where used).
  passage: (passageId: string, translation: string) => ['passage', passageId, translation] as const,
};

export function useStories() {
  return useQuery({
    queryKey: queryKeys.stories,
    queryFn: ({ signal }) => api.listStories({ signal }),
  });
}

export const isFixtureApi = api.isFixture;
