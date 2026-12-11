import type { StorySummary } from '@/schemas';
import { t } from '@/strings/en';

import type { VersewoodApi } from './endpoints';
import { ApiError } from './errors';

// SAMPLE DATA. Used only while EXPO_PUBLIC_API_URL is empty, and always badged in the UI
// (`isFixture`). Story summaries only, with original one-line descriptions. Scripture is
// never faked here: passages answer "unavailable" so the real offline state shows.

const cover = (id: string): StorySummary['coverAsset'] => ({
  id: `${id}-cover`,
  kind: 'image',
  url: `https://example.invalid/fixtures/${id}-cover.webp`,
  sha256: '0'.repeat(64),
  bytes: 1,
  mime: 'image/webp',
});

const story = (
  id: string,
  title: string,
  reference: string,
  testament: 'old' | 'new',
  description: string,
  themes: string[],
  estimatedMinutes: number,
): StorySummary => ({
  id,
  title,
  description,
  testament,
  reference,
  coverAsset: cover(id),
  themes,
  estimatedMinutes,
  modes: ['explore'],
  contentVersion: 1,
});

export const FIXTURE_STORIES: StorySummary[] = [
  story('peace-in-the-storm', 'Peace in the Storm', 'Mark 4:35–41', 'new', 'A night crossing, a fierce storm, and the friends who woke Jesus.', ['trust', 'fear'], 4),
  story('the-burning-bush', 'The Burning Bush', 'Exodus 3', 'old', 'Moses meets God in the wilderness and is given a task.', ['calling'], 5),
  story('the-lost-sheep', 'The Lost Sheep', 'Luke 15:3–7', 'new', 'A shepherd leaves the ninety-nine to find the one.', ['belonging'], 3),
  story('in-the-beginning', 'In the Beginning', 'Genesis 1–2', 'old', 'Light, land, life and the first people.', ['creation'], 5),
  story('daniel-and-the-lions', 'Daniel and the Lions', 'Daniel 6', 'old', 'Daniel keeps praying, even when it is forbidden.', ['courage'], 5),
];

let warned = false;
function warnOnce() {
  if (warned || !__DEV__) return;
  warned = true;
  console.info('[api] EXPO_PUBLIC_API_URL is empty: serving sample fixture data.');
}

const unavailable = () =>
  new ApiError({ kind: 'http', status: 503, code: 'FIXTURE_UNAVAILABLE', requestId: 'fixture', message: t.errors.unavailableBody });

const accountsUnavailable = async (): Promise<never> => {
  throw new ApiError({ kind: 'http', status: 503, code: 'ACCOUNTS_UNAVAILABLE', requestId: 'fixture', message: t.errors.unavailableBody });
};

export function createFixtureApi(): VersewoodApi {
  return {
    isFixture: true,
    async getHealth() {
      warnOnce();
      return { status: 'ok' };
    },
    async listStories() {
      warnOnce();
      return { items: FIXTURE_STORIES, nextCursor: null };
    },
    async getStory() {
      warnOnce();
      throw unavailable();
    },
    async listTranslations() {
      warnOnce();
      return [];
    },
    async getPassage() {
      warnOnce();
      throw unavailable();
    },
    // Sample data has no accounts: every account call answers 503, never fake success.
    deleteAccount: accountsUnavailable,
    getAccountLibrary: accountsUnavailable,
    putProgress: accountsUnavailable,
    putBookmark: accountsUnavailable,
    deleteBookmark: accountsUnavailable,
  };
}
