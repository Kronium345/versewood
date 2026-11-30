import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Compass, House, LibraryBig } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_HEIGHT, TabBar } from '@/components/ui/tab-bar';
import { t } from '@/strings/en';
import { tw } from '@/theme';

export type AppTab = 'index' | 'explore' | 'library';

const tabs = [
  { key: 'index', label: t.tabs.home, icon: House },
  { key: 'explore', label: t.tabs.explore, icon: Compass },
  { key: 'library', label: t.tabs.library, icon: LibraryBig },
] as const;

/** How far tab screens pad their bottom so content scrolls clear of the floating bar. */
export function useTabBarInset() {
  return useSafeAreaInsets().bottom + 8 + TAB_BAR_HEIGHT;
}

/** The floating tab bar of the `(tabs)` navigator. Tab screens stay mounted, so switching is instant. */
export function AppTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const active = (state.routes[state.index]?.name ?? 'index') as AppTab;
  return (
    <TabBar
      items={[...tabs]}
      activeKey={active}
      onPress={(key) => {
        const route = state.routes.find((item) => item.name === key);
        if (route && key !== active) navigateToTab(route.key);
      }}
      style={[tw`absolute left-4 right-4`, { bottom: insets.bottom + 8 }]}
    />
  );
}
