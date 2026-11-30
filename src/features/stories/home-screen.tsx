import { router } from 'expo-router';
import { BookOpen, Settings } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { useTabBarInset } from '@/components/app-tab-bar';
import { AppText, Badge, EmptyState, ErrorState, Screen } from '@/components/ui';
import { IconButton } from '@/components/ui/icon-button';
import { errorKindOf, isFixtureApi, useStories } from '@/services/api';
import { t } from '@/strings/en';
import { tw, useTheme } from '@/theme';

import { StoryCard } from './story-card';

function Stories() {
  const { color } = useTheme();
  const { data, error, isPending, refetch } = useStories();

  if (isPending) {
    return (
      <View style={tw`items-center py-10`} accessibilityLabel={t.home.loading}>
        <ActivityIndicator color={color('ink')} />
      </View>
    );
  }
  if (error) return <ErrorState kind={errorKindOf(error)} onRetry={() => refetch()} />;
  if (data.items.length === 0) return <EmptyState icon={BookOpen} title={t.home.emptyTitle} body={t.home.emptyBody} />;

  return (
    <View style={tw`gap-3`}>
      {data.items.map((story) => (
        <StoryCard key={story.id} story={story} />
      ))}
    </View>
  );
}

export function HomeScreen() {
  const bottomInset = useTabBarInset();
  return (
    <Screen bottomInset={bottomInset}>
      <View style={tw`flex-row items-start justify-between gap-4`}>
        <View style={tw`flex-1 gap-1`}>
          <AppText variant="display">{t.home.title}</AppText>
          <AppText variant="body" tone="muted">
            {t.home.subtitle}
          </AppText>
        </View>
        <IconButton icon={Settings} label={t.settings.open} onPress={() => router.push('/settings')} />
      </View>
      <View style={tw`flex-row items-center justify-between gap-3`}>
        <AppText variant="heading">{t.home.storiesHeading}</AppText>
        {isFixtureApi ? <Badge label={t.badges.sample} kind="sample" /> : null}
      </View>
      <Stories />
    </Screen>
  );
}
