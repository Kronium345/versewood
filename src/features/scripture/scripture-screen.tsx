import { useLocalSearchParams } from 'expo-router';
import { BookOpen } from 'lucide-react-native';

import { AppText, Badge, EmptyState, Screen } from '@/components/ui';
import { t } from '@/strings/en';

// Shell (plan 01): passages load from the backend in the Scripture plan. Never fake text here.
export function ScriptureScreen() {
  const { storyId } = useLocalSearchParams<{ storyId: string }>();
  return (
    <Screen edges={['bottom']}>
      <Badge label={t.badges.scripture} kind="scripture" />
      <AppText variant="caption">{storyId}</AppText>
      <EmptyState icon={BookOpen} title={t.story.scriptureTitle} body={t.story.scriptureEmpty} />
    </Screen>
  );
}
