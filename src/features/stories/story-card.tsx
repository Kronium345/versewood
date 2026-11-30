import { router } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Card, Icon } from '@/components/ui';
import type { StorySummary } from '@/schemas';
import { t } from '@/strings/en';
import { tw, useTheme } from '@/theme';

export function StoryCard({ story }: { story: StorySummary }) {
  const { color } = useTheme();
  return (
    <Card
      onPress={() => router.push(`/story/${story.id}`)}
      accessibilityLabel={`${story.title}, ${story.reference}, ${t.story.minutes(story.estimatedMinutes)}`}
    >
      <View style={tw`flex-row items-center gap-4`}>
        <View style={[tw`h-14 w-14 items-center justify-center rounded-md`, { backgroundColor: color('canvas') }]}>
          <Icon icon={BookOpen} tone="accent" />
        </View>
        <View style={tw`flex-1 gap-1`}>
          <AppText variant="title">{story.title}</AppText>
          <AppText variant="caption">
            {story.reference} · {t.story.minutes(story.estimatedMinutes)}
          </AppText>
          <AppText variant="body" tone="muted" numberOfLines={2}>
            {story.description}
          </AppText>
        </View>
      </View>
    </Card>
  );
}
