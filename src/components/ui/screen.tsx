import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { tw, useTheme } from '@/theme';

/**
 * Safe-area screen on the canvas color with the `screen` side padding. Scrolls by default
 * so large text never gets cut off. `bottomInset` leaves room for the tab bar.
 */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  bottomInset = 0,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  bottomInset?: number;
}) {
  const { color } = useTheme();
  const content = [tw`px-screen pt-4 gap-6`, { paddingBottom: bottomInset + 24 }];

  return (
    <SafeAreaView edges={edges} style={[tw`flex-1`, { backgroundColor: color('canvas') }]}>
      {scroll ? (
        <ScrollView contentContainerStyle={content}>{children}</ScrollView>
      ) : (
        <View style={[tw`flex-1`, ...content]}>{children}</View>
      )}
    </SafeAreaView>
  );
}
