import { LibraryBig } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { useTabBarInset } from '@/components/app-tab-bar';
import { AppText, EmptyState, ErrorState, Screen } from '@/components/ui';
import { StoryCard } from '@/features/stories/story-card';
import { useStories } from '@/services/api';
import { useLibrary } from '@/storage/queries';
import { t } from '@/strings/en';
import { tw, useTheme } from '@/theme';

/** Saved and started stories for the local profile, read from SQLite on this device. */
export function LibraryScreen() {
  const bottomInset = useTabBarInset();
  const { color } = useTheme();
  const library = useLibrary();
  const stories = useStories();

  let body: React.ReactNode;
  if (library.isPending) {
    body = <ActivityIndicator color={color('ink')} style={tw`py-10`} />;
  } else if (library.error) {
    body = <ErrorState kind="generic" onRetry={() => library.refetch()} />;
  } else {
    const ids = new Set([...library.data.progress.map((p) => p.storyId), ...library.data.bookmarks.map((b) => b.storyId)]);
    const known = (stories.data?.items ?? []).filter((story) => ids.has(story.id));
    body =
      known.length === 0 ? (
        <EmptyState icon={LibraryBig} title={t.library.emptyTitle} body={t.library.emptyBody} />
      ) : (
        <View style={tw`gap-3`}>
          {known.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </View>
      );
  }

  return (
    <Screen bottomInset={bottomInset}>
      <AppText variant="display">{t.library.title}</AppText>
      {body}
    </Screen>
  );
}
