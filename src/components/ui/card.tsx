import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { tw, useTheme } from '@/theme';

/** Rounded surface with a hairline border and soft shadow. Pressable when `onPress` is given. */
export function Card({
  children,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { color } = useTheme();
  const style = [
    tw`rounded-lg p-4`,
    {
      backgroundColor: color('surface'),
      borderWidth: 1,
      borderColor: color('border'),
      boxShadow: `0 4px 16px ${color('shade')}`,
    },
  ];

  if (!onPress) return <View style={style}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...style, { opacity: pressed ? 0.85 : 1 }]}
    >
      {children}
    </Pressable>
  );
}
