import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getDb } from './db';
import { listBookmarks, listProgress, resetLocalData } from './repositories';

// Local reads go through React Query too: it runs only on the client (never in the web
// server render), dedupes, and lets a reset refresh every screen at once.

export const localKeys = {
  all: ['local'] as const,
  library: ['local', 'library'] as const,
};

export function useLibrary() {
  return useQuery({
    queryKey: localKeys.library,
    queryFn: async () => {
      const db = await getDb();
      const [bookmarks, progress] = await Promise.all([listBookmarks(db), listProgress(db)]);
      return { bookmarks, progress };
    },
    retry: false,
    staleTime: Infinity,
  });
}

export function useResetLocalData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => resetLocalData(await getDb()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: localKeys.all }),
  });
}
