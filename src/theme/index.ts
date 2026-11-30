import { useColorScheme } from 'react-native';
import { create, type TwConfig } from 'twrnc';

import {
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_600SemiBold,
  AtkinsonHyperlegibleNext_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible-next';
import { Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';

// All tokens live in tailwind.config.js.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require('../../tailwind.config.js') as TwConfig & {
  semantic: Record<SemanticColor, [string, string]>;
};

/** twrnc for layout, spacing, radii and type (`type-*`). Colors that follow the theme come from useTheme. */
export const tw = create(config);

export type SemanticColor =
  | 'canvas'
  | 'surface'
  | 'ink'
  | 'muted'
  | 'border'
  | 'primary'
  | 'on-primary'
  | 'accent'
  | 'danger'
  | 'shade';

export type BrandColor = 'forest' | 'olive' | 'gold' | 'parchment' | 'clay';

export type ColorScheme = 'light' | 'dark';

export const semanticColors = config.semantic;

/** A semantic color's value in one scheme. */
export function resolveColor(token: SemanticColor, scheme: ColorScheme): string {
  const pair = semanticColors[token];
  return scheme === 'dark' ? pair[1] : pair[0];
}

/** A brand color (the same in both themes). */
export function brandColor(token: BrandColor): string {
  return tw.color(token) ?? 'transparent';
}

/**
 * The current scheme and its colors. Components call this (rather than reading a module
 * value) so React Compiler re-renders them when the system theme changes.
 */
export function useTheme() {
  const scheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, color: (token: SemanticColor) => resolveColor(token, scheme) };
}

export type TextVariant =
  | 'display'
  | 'heading'
  | 'title'
  | 'body'
  | 'body-strong'
  | 'caption'
  | 'label'
  | 'button';

/** Font files for useFonts in the root layout; keys match tailwind.config.js `fontFamily`. */
export const fonts = {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_600SemiBold,
  AtkinsonHyperlegibleNext_700Bold,
};

export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32 } as const;

/** Control heights. `md` (48) meets both iOS 44pt and Android 48dp touch targets. */
export const control = { sm: 40, md: 48, lg: 56 } as const;

export const motion = {
  fast: 150, // press, toggle feedback
  base: 250, // element enter/exit
  slow: 400, // sheets, screens
} as const;
