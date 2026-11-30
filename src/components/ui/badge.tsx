import { View } from 'react-native';

import { tw, useTheme } from '@/theme';

import { AppText } from './text';

/**
 * Small label. `sample` marks fixture data and `prototype` marks placeholder art/audio
 * (AGENTS.md: fixtures and placeholders are always visibly marked). `retelling` and
 * `scripture` keep original stories and verbatim Scripture visibly apart.
 */
export function Badge({ label, kind = 'neutral' }: { label: string; kind?: 'neutral' | 'sample' | 'retelling' | 'scripture' | 'prototype' }) {
  const { color } = useTheme();
  const strong = kind === 'scripture';
  const warn = kind === 'sample' || kind === 'prototype';
  return (
    <View
      style={[
        tw`self-start rounded-full px-3 py-1`,
        {
          backgroundColor: strong ? color('primary') : color('surface'),
          borderWidth: 1,
          borderColor: warn ? color('accent') : strong ? color('primary') : color('border'),
        },
      ]}
    >
      <AppText variant="label" tone={strong ? 'on-primary' : 'ink'}>
        {label}
      </AppText>
    </View>
  );
}
