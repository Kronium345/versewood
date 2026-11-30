/**
 * Renders the Versewood splash image from the brand mark (ported from Havenly's script):
 *   assets/images/splash-icon.png  the gold leaf-and-book mark on a transparent square.
 *                                  app.json's expo-splash-screen plugin centres it on
 *                                  forest (#172F28) at `imageWidth`.
 *
 * Android 12+ shows the splash image through the system splash API, which fits it into
 * an `imageWidth`-dp box and shows only a 96 dp-radius circle of it. The mark's corners
 * would be cut, so it is scaled to sit inside that circle with a margin. Keep
 * IMAGE_WIDTH equal to app.json's imageWidth.
 *
 * Run: npm run generate:splash
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// Gold on the forest splash; the SVG is drawn in forest ink.
const INK = '#172F28';
const GOLD = '#F4DFAB';
const markSvg = Buffer.from(readFileSync(join(root, 'assets/brand/versewood-mark.svg'), 'utf8').replaceAll(INK, GOLD));

// Trimmed to the mark itself, so the scale below measures the drawing, not the canvas.
const logo = await sharp(await sharp(markSvg, { density: 400 }).resize(1200, 1200).png().toBuffer())
  .trim()
  .png()
  .toBuffer();

// The farthest visible logo pixel from the centre decides how small it must be.
const { data, info } = await sharp(logo).raw().toBuffer({ resolveWithObject: true });
let reach = 0;
for (let y = 0; y < info.height; y++) {
  for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] === 0) continue;
    reach = Math.max(reach, Math.hypot(x + 0.5 - info.width / 2, y + 0.5 - info.height / 2));
  }
}

// Android's visible circle is 96 dp of the IMAGE_WIDTH-dp box; keep 8% inside it.
const IMAGE_WIDTH = 200;
const SIZE = 1200; // square output
const radius = (96 / IMAGE_WIDTH) * SIZE * 0.92;
const scale = radius / reach;
const scaled = await sharp(logo)
  .resize(Math.round(info.width * scale), Math.round(info.height * scale))
  .png()
  .toBuffer();
const { width: w, height: h } = await sharp(scaled).metadata();

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: transparent } })
  .composite([{ input: scaled, left: Math.round((SIZE - w) / 2), top: Math.round((SIZE - h) / 2) }])
  .png({ compressionLevel: 9 })
  .toFile(join(root, 'assets/images/splash-icon.png'));

console.log(`Wrote assets/images/splash-icon.png (${SIZE}×${SIZE}, mark ${w}×${h} inside Android's splash circle)`);
