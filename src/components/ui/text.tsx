import { Text, type TextProps } from 'react-native';

import { tw, useTheme, type SemanticColor, type TextVariant } from '@/theme';

export type TextTone = Extract<SemanticColor, 'ink' | 'muted' | 'on-primary' | 'accent' | 'danger'>;

// Reading text is ink; supporting text is muted.
const DEFAULT_TONE: Record<TextVariant, TextTone> = {
  display: 'ink',
  heading: 'ink',
  title: 'ink',
  body: 'ink',
  'body-strong': 'ink',
  caption: 'muted',
  label: 'ink',
  button: 'ink',
};

const HEADINGS = new Set<TextVariant>(['display', 'heading', 'title']);

/** All text goes through AppText so fonts, sizes and theme colors stay consistent. */
export function AppText({
  variant = 'body',
  tone,
  style,
  ...props
}: TextProps & { variant?: TextVariant; tone?: TextTone }) {
  const { color } = useTheme();
  return (
    <Text
      accessibilityRole={HEADINGS.has(variant) ? 'header' : undefined}
      style={[tw.style(`type-${variant}`), { color: color(tone ?? DEFAULT_TONE[variant]) }, style]}
      {...props}
    />
  );
}
