import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, MessageCircleHeart, Play } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Badge, Button, Screen } from '@/components/ui';
import { t } from '@/strings/en';
import { tw } from '@/theme';

// Shell (plan 01): the real detail view reads the manifest in the story-player plan.
export function StoryDetailScreen() {
  const { storyId } = useLocalSearchParams<{ storyId: string }>();
  return (
    <Screen edges={['bottom']}>
      <View style={tw`gap-2`}>
        <Badge label={t.badges.retelling} kind="retelling" />
        <AppText variant="heading">{storyId}</AppText>
      </View>
      <View style={tw`gap-3`}>
        <Button label={t.story.play} icon={Play} onPress={() => router.push(`/story/${storyId}/play`)} />
        <Button
          label={t.story.scripture}
          icon={BookOpen}
          variant="secondary"
          onPress={() => router.push(`/story/${storyId}/scripture`)}
        />
        <Button
          label={t.story.reflect}
          icon={MessageCircleHeart}
          variant="secondary"
          onPress={() => router.push(`/story/${storyId}/reflect`)}
        />
      </View>
    </Screen>
  );
}
