// Phones do not need the full photo. At build time every webp in public/media gets a smaller copy next to it
// in dist (photo.webp -> photo-sm.webp), so nobody has to make or commit two sizes.
// src/lib/photos.ts writes the matching srcset. Photos that already come with a hand-made small version are left alone.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

/** Width of the small copy: portraits are shown in a grid, everything else can fill a phone screen. */
export const smallWidth = (path) => (path.includes('/team/') ? 400 : 800);
export const smallName = (path) => path.replace(/\.webp$/, '-sm.webp');

export default function smallPhotos() {
  return {
    name: 'small-photos',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const media = join(fileURLToPath(dir), 'media');
        const files = readdirSync(media, { recursive: true }).map((f) => join(media, f)).filter((f) => f.endsWith('.webp'));
        const originals = files.filter((f) => !f.endsWith('-sm.webp') && !files.includes(smallName(f)));
        await Promise.all(originals.map((f) => sharp(f).resize({ width: smallWidth(f), withoutEnlargement: true }).webp({ quality: 74 }).toFile(smallName(f))));
        logger.info(`${originals.length} small photos written`);
      },
    },
  };
}
