/**
 * Renders the Versewood app icon PNGs from assets/brand/versewood-mark.svg.
 *   assets/images/icon.png       1024×1024 full icon (forest + gold mark), used by app.json `icon`
 *   assets/images/logo-mark.png  1024×1024 transparent mark, source for the Android adaptive
 *                                foreground and the monochrome (themed) icon
 *   assets/images/favicon.png    48×48 web favicon
 *   assets/images/notification-icon.png  96×96 white mark for Android notifications
 *
 * Then run scripts/generate-android-adaptive-foreground.mjs.
 *
 * Run: npm run generate:app-icon
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const markSvg = join(root, 'assets/brand/versewood-mark.svg');

const SIZE = 1024;
// Brand forest (AGENTS.md Design system). Keep in step with app.json adaptiveIcon backgroundColor.
const BACKGROUND = '#172F28';
// The mark is drawn in ink (forest) in the SVG; on the forest icon it's gold for contrast.
const INK = '#172F28';
const MARK_COLOR = '#F4DFAB';

const markSource = Buffer.from(readFileSync(markSvg, 'utf8').replaceAll(INK, MARK_COLOR));
const mark = await sharp(markSource, { density: 300 }).resize(SIZE, SIZE).png().toBuffer();

await sharp(mark).toFile(join(root, 'assets/images/logo-mark.png'));

const icon = await sharp({
  create: { width: SIZE, height: SIZE, channels: 4, background: BACKGROUND },
})
  .composite([{ input: mark }])
  // iOS rejects icons with transparency, so the full icon is flattened onto the forest.
  .flatten({ background: BACKGROUND })
  .removeAlpha()
  .png()
  .toBuffer();

await sharp(icon).toFile(join(root, 'assets/images/icon.png'));
await sharp(icon).resize(48, 48).png().toFile(join(root, 'assets/images/favicon.png'));

// Android notification icon (expo-notifications plugin): 96×96, all white on transparent.
const whiteMark = Buffer.from(readFileSync(markSvg, 'utf8').replaceAll(INK, '#FFFFFF'));
await sharp(whiteMark, { density: 300 }).resize(96, 96).png().toFile(join(root, 'assets/images/notification-icon.png'));

console.log('Wrote assets/images/icon.png, logo-mark.png, favicon.png and notification-icon.png');
