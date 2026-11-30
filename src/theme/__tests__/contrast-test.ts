import { contrastRatio } from '../contrast';
import { brandColor, resolveColor, type ColorScheme, type SemanticColor } from '../index';

// Every pair the UI draws, with its WCAG minimum: 4.5 for body text, 3 for large text,
// icons and control boundaries.
const PAIRS: [SemanticColor, SemanticColor, number][] = [
  ['ink', 'canvas', 4.5],
  ['ink', 'surface', 4.5],
  ['muted', 'canvas', 4.5],
  ['muted', 'surface', 4.5],
  ['on-primary', 'primary', 4.5],
  ['danger', 'canvas', 4.5],
  ['danger', 'surface', 4.5],
  ['accent', 'canvas', 3],
  ['accent', 'surface', 3],
  ['primary', 'canvas', 3],
  ['primary', 'surface', 3],
];

describe.each<ColorScheme>(['light', 'dark'])('%s theme', (scheme) => {
  test.each(PAIRS)('%s on %s ≥ %d:1', (fg, bg, min) => {
    expect(contrastRatio(resolveColor(fg, scheme), resolveColor(bg, scheme))).toBeGreaterThanOrEqual(min);
  });
});

test('gold is never readable as small text on parchment', () => {
  // Guards the AGENTS.md rule: this pair must stay below body-text contrast.
  expect(contrastRatio(brandColor('gold'), brandColor('parchment'))).toBeLessThan(4.5);
});
