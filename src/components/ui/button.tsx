import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { control, tw, useTheme, type SemanticColor } from '@/theme';

import { Icon } from './icon';
import { AppText, type TextTone } from './text';

type Variant = 'primary' | 'secondary' | 'ghost';

const LOOK: Record<Variant, { fill: SemanticColor | null; border: SemanticColor | null; text: TextTone }> = {
  primary: { fill: 'primary', border: null, text: 'on-primary' },
  secondary: { fill: 'surface', border: 'border', text: 'ink' },
  ghost: { fill: null, border: null, text: 'ink' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: 'md' | 'lg';
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  const { color } = useTheme();
  const look = LOOK[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        tw`flex-row items-center justify-center rounded-full px-6`,
        {
          minHeight: control[size],
          backgroundColor: look.fill ? color(look.fill) : 'transparent',
          borderWidth: look.border ? 1 : 0,
          borderColor: look.border ? color(look.border) : 'transparent',
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color(look.text)} />
      ) : (
        <View style={tw`flex-row items-center gap-2`}>
          {icon ? <Icon icon={icon} size="md" tone={look.text} /> : null}
          <AppText variant="button" tone={look.text}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}
