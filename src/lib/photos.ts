import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';
import { smallName, smallWidth } from '../integrations/small-photos.mjs';

/** srcset for a photo in public/media, pairing it with the small copy the build makes.
 *  Undefined in dev, and for files that are not webp or are already small: the plain src is used then. */
export async function photoSrcset(src: string): Promise<string | undefined> {
  const file = join(process.cwd(), 'public', src);
  if (!import.meta.env.PROD || !src.endsWith('.webp') || !existsSync(file)) return undefined;
  const { width } = await imageMetadata(readFileSync(file), src);
  return width > smallWidth(src) ? `${smallName(src)} ${smallWidth(src)}w, ${src} ${width}w` : undefined;
}

/** Shown sizes. Phone values sit below the true width on purpose: a 3x screen then gets the small copy,
 *  which is still more than twice the size it is shown at. */
export const photoSizes = {
  gallery: '(max-width: 640px) 60vw, (max-width: 1280px) 45vw, 560px',
  day: '(max-width: 860px) 65vw, 60vw',
  club: '(max-width: 960px) 65vw, 580px',
  stage: '(max-width: 640px) 65vw, 1170px',
  person: '(max-width: 960px) 30vw, 280px',
  officer: '(max-width: 900px) 65vw, 240px',
};
