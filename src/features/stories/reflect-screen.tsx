import { useLocalSearchParams } from 'expo-router';
import { MessageCircleHeart } from 'lucide-react-native';

import { AppText, EmptyState, Screen } from '@/components/ui';
import { t } from '@/strings/en';

// Shell (plan 01): reflection questions come from the manifest in the story plan.
export function ReflectScreen() {
  const { storyId } = useLocalSearchParams<{ storyId: string }>();
  return (
    <Screen edges={['bottom']}>
      <AppText variant="caption">{storyId}</AppText>
      <EmptyState icon={MessageCircleHeart} title={t.story.reflectTitle} body={t.story.reflectEmpty} />
    </Screen>
  );
}
