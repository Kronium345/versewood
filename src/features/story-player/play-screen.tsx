import { useLocalSearchParams } from 'expo-router';
import { Play } from 'lucide-react-native';

import { AppText, EmptyState, Screen } from '@/components/ui';
import { t } from '@/strings/en';

// Shell (plan 01): the scene player arrives in its own plan.
export function PlayScreen() {
  const { storyId } = useLocalSearchParams<{ storyId: string }>();
  return (
    <Screen edges={['bottom']}>
      <AppText variant="caption">{storyId}</AppText>
      <EmptyState icon={Play} title={t.story.playTitle} body={t.story.playEmpty} />
    </Screen>
  );
}
