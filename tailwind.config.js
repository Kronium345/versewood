// Versewood design tokens: the single source of truth for colors, type, spacing, radii
// and shadows. Read them through `@/theme` (`tw`, `useTheme().color`); never hardcode them.
const { plugin } = require('twrnc');

// Brand colors (AGENTS.md Design system). Fixed in both themes.
const brand = {
  forest: '#172F28',
  olive: '#294D40',
  gold: '#F4DFAB',
  parchment: '#FAF5E9',
  clay: '#B76A3E',
};

// Semantic colors follow the system theme: [light, dark]. Components read them with
// `useTheme().color(token)`, never `dark:` classes: React Compiler would cache a constant
// tw`` call and freeze it in one theme. Every text/background pair is contrast-tested
// in src/theme/__tests__/contrast-test.ts.
const semantic = {
  canvas: [brand.parchment, brand.forest], // screen background
  surface: ['#FFFFFF', '#1F3B33'], // cards, sheets
  ink: [brand.forest, brand.parchment], // primary text and icons
  muted: ['#4E5F57', '#C2CCC6'], // secondary text
  border: ['#E3D8C1', '#36574C'],
  primary: [brand.forest, brand.gold], // primary button fill, active tab
  'on-primary': [brand.parchment, brand.forest], // text/icons on primary
  accent: [brand.clay, '#E0A27C'], // large highlights and icons only, never body text
  danger: ['#A8322A', '#F2B8B2'],
  // Soft shadow under raised cards and the Dynamic Island banner.
  shade: ['rgba(23, 47, 40, 0.14)', 'rgba(0, 0, 0, 0.45)'],
};

const colors = {
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
  ...brand,
  // Light values as plain utilities (e.g. for twrnc previews); runtime colors use useTheme.
  ...Object.fromEntries(Object.entries(semantic).map(([name, [light]]) => [name, light])),
};

// One family per weight: `font-bold` sets fontFamily, never fontWeight.
const fontFamily = {
  'serif-semibold': 'Fraunces_600SemiBold',
  'serif-bold': 'Fraunces_700Bold',
  regular: 'AtkinsonHyperlegibleNext_400Regular',
  medium: 'AtkinsonHyperlegibleNext_500Medium',
  semibold: 'AtkinsonHyperlegibleNext_600SemiBold',
  bold: 'AtkinsonHyperlegibleNext_700Bold',
};

// [size, lineHeight, letterSpacing, family]. Line heights stay at or above each font's
// own height (Fraunces 1.233×, Atkinson 1.30× its size) so Android never clips descenders.
const typeScale = {
  display: [40, 50, -0.8, 'serif-bold'],
  heading: [30, 38, -0.4, 'serif-semibold'],
  title: [22, 28, -0.2, 'serif-semibold'],
  body: [17, 26, 0, 'regular'],
  'body-strong': [17, 26, 0, 'semibold'],
  caption: [14, 20, 0, 'regular'],
  label: [13, 18, 0.2, 'semibold'],
  button: [17, 24, 0, 'bold'],
};

// `type-*` set family, size, line height and tracking (color comes from AppText).
// Built as style objects: twrnc's string parser would turn `font-bold` into fontWeight.
const typeUtilities = Object.fromEntries(
  Object.entries(typeScale).map(([name, [fontSize, lineHeight, letterSpacing, family]]) => [
    `type-${name}`,
    { fontFamily: fontFamily[family], fontSize, lineHeight, letterSpacing },
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  // Not a Tailwind key: read by src/theme for runtime colors.
  semantic,
  typeScale,
  theme: {
    // Replaces Tailwind's palette so only Versewood tokens exist.
    colors,
    fontFamily,
    borderRadius: {
      none: '0px',
      sm: '8px',
      md: '12px',
      lg: '16px',
      xl: '24px',
      '2xl': '32px',
      full: '9999px',
    },
    extend: {
      spacing: {
        screen: '20px',
      },
    },
  },
  plugins: [
    // twrnc keeps only the last addUtilities call per plugin: keep them all here.
    plugin(({ addUtilities }) => {
      addUtilities(typeUtilities);
    }),
  ],
};
