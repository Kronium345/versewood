import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { control, tw, useTheme } from '@/theme';

import { Icon } from './icon';

/** A round icon-only button with a 48×48 touch target and a required screen-reader label. */
export function IconButton({ icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        tw`items-center justify-center rounded-full`,
        {
          width: control.md,
          height: control.md,
          backgroundColor: color('surface'),
          borderWidth: 1,
          borderColor: color('border'),
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Icon icon={icon} size="md" />
    </Pressable>
  );
}
