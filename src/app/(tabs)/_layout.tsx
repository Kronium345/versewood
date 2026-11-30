import { Tabs } from 'expo-router/js-tabs';

import { AppTabBar } from '@/components/app-tab-bar';
import { useTheme } from '@/theme';

// JS tabs with our own floating bar: tab screens stay mounted after their first visit,
// so switching is instant and each tab keeps its scroll position.
export default function TabsLayout() {
  const { color } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'none', sceneStyle: { backgroundColor: color('canvas') } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="library" />
    </Tabs>
  );
}
