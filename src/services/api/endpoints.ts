import {
  healthSchema,
  scripturePassageSchema,
  storyListSchema,
  storyManifestSchema,
  translationListSchema,
  type ScripturePassage,
  type StoryList,
  type StoryManifest,
  type Translation,
} from '@/schemas';

import type { ApiClient } from './client';

type Signal = { signal?: AbortSignal };

/** Everything the app asks the backend for. The fixture adapter implements the same shape. */
export type VersewoodApi = {
  /** True when this is the bundled sample adapter, so screens can badge the data. */
  readonly isFixture: boolean;
  getHealth(options?: Signal): Promise<{ status: 'ok' }>;
  listStories(params?: { limit?: number; cursor?: string | null } & Signal): Promise<StoryList>;
  getStory(storyId: string, options?: Signal): Promise<StoryManifest>;
  listTranslations(options?: Signal): Promise<Translation[]>;
  getPassage(passageId: string, translation: string, options?: Signal): Promise<ScripturePassage>;
  /** DELETE /v1/account: removes the parent's synced data and their Supabase Auth user. */
  deleteAccount(accessToken: string): Promise<void>;
};

export function createHttpApi(client: ApiClient): VersewoodApi {
  return {
    isFixture: false,
    getHealth: (options) => client.get('/health', healthSchema, options),
    listStories: ({ limit = 20, cursor, signal } = {}) => {
      const query = new URLSearchParams({ limit: String(limit) });
      if (cursor) query.set('cursor', cursor);
      return client.get(`/v1/stories?${query}`, storyListSchema, { signal });
    },
    getStory: (storyId, options) =>
      client.get(`/v1/stories/${encodeURIComponent(storyId)}`, storyManifestSchema, options),
    listTranslations: async (options) =>
      (await client.get('/v1/scripture/translations', translationListSchema, options)).items,
    getPassage: (passageId, translation, options) =>
      client.get(
        `/v1/scripture/passages/${encodeURIComponent(passageId)}?translation=${encodeURIComponent(translation)}`,
        scripturePassageSchema,
        options,
      ),
    deleteAccount: (accessToken) => client.delete('/v1/account', { accessToken }),
  };
}
