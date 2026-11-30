import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { HomeScreen } from '@/features/stories/home-screen';
import { api, ApiError } from '@/services/api';
import { FIXTURE_STORIES } from '@/services/api/fixtures';
import { t } from '@/strings/en';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HomeScreen />
    </QueryClientProvider>,
  );
}

afterEach(() => jest.restoreAllMocks());

test('shows the title, Settings, and the story list', async () => {
  jest.spyOn(api, 'listStories').mockResolvedValue({ items: FIXTURE_STORIES, nextCursor: null });
  await renderHome();
  expect(screen.getByText(t.home.title)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.settings.open })).toBeTruthy();
  expect(await screen.findByText('Peace in the Storm')).toBeTruthy();
});

test('shows the offline state with a retry when the request fails offline', async () => {
  jest.spyOn(api, 'listStories').mockRejectedValue(new ApiError({ kind: 'network', message: 'offline' }));
  await renderHome();
  expect(await screen.findByText(t.errors.offlineTitle)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.errors.retry })).toBeTruthy();
});
