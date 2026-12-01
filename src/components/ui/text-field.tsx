import { TextInput, View, type TextInputProps } from 'react-native';

import { control, tw, useTheme } from '@/theme';

import { AppText } from './text';

/** Labelled text input (visible label, 48pt min height, danger border + message on error). */
export function TextField({
  label,
  error,
  style,
  ...props
}: Omit<TextInputProps, 'placeholderTextColor'> & { label: string; error?: string | null }) {
  const { color } = useTheme();
  return (
    <View style={tw`gap-1.5`}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? undefined}
        placeholderTextColor={color('muted')}
        style={[
          tw.style('type-body', 'rounded-md px-4'),
          {
            minHeight: control.md,
            color: color('ink'),
            backgroundColor: color('surface'),
            borderWidth: 1,
            borderColor: error ? color('danger') : color('border'),
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
