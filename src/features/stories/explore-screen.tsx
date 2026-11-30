import { Compass } from 'lucide-react-native';

import { useTabBarInset } from '@/components/app-tab-bar';
import { AppText, EmptyState, Screen } from '@/components/ui';
import { t } from '@/strings/en';

export function ExploreScreen() {
  const bottomInset = useTabBarInset();
  return (
    <Screen bottomInset={bottomInset}>
      <AppText variant="display">{t.explore.title}</AppText>
      <EmptyState icon={Compass} title={t.explore.emptyTitle} body={t.explore.emptyBody} />
    </Screen>
  );
}
