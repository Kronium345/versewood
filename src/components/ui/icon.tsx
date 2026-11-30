import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { iconSize, useTheme, type SemanticColor } from '@/theme';

/**
 * Lucide icons at stroke 2. `filled` marks active states (lucide only ships outlines).
 * Decorative: the wrapper hides it from screen readers (the control around it carries the label).
 */
export function Icon({
  icon: IconComponent,
  size = 'lg',
  tone = 'ink',
  filled = false,
}: {
  icon: LucideIcon;
  size?: keyof typeof iconSize;
  tone?: SemanticColor;
  filled?: boolean;
}) {
  const { color } = useTheme();
  const value = color(tone);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <IconComponent size={iconSize[size]} color={value} strokeWidth={2} fill={filled ? value : 'none'} />
    </View>
  );
}
