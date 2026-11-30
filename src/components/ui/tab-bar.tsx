import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { control, tw, useTheme } from '@/theme';

import { Icon } from './icon';
import { AppText } from './text';

/** Height of the bar itself (items + padding). Tab screens pad their content by this plus the bottom inset. */
export const TAB_BAR_HEIGHT = control.lg + 12;

/** Presentational tab bar: a rounded paper surface with one item per tab. */
export function TabBar<K extends string>({
  items,
  activeKey,
  onPress,
  style,
}: {
  items: { key: K; label: string; icon: LucideIcon }[];
  activeKey: K;
  onPress: (key: K) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { color } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        tw`flex-row items-center rounded-full p-1.5`,
        {
          height: TAB_BAR_HEIGHT,
          backgroundColor: color('surface'),
          borderWidth: 1,
          borderColor: color('border'),
          boxShadow: `0 8px 24px ${color('shade')}`,
        },
        style,
      ]}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            onPress={() => onPress(item.key)}
            style={[
              tw`flex-1 flex-row items-center justify-center gap-2 rounded-full`,
              { height: control.lg, backgroundColor: active ? color('primary') : 'transparent' },
            ]}
          >
            <Icon icon={item.icon} size="md" tone={active ? 'on-primary' : 'ink'} />
            <AppText variant="label" tone={active ? 'on-primary' : 'ink'} numberOfLines={1}>
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
