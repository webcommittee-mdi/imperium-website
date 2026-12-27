import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { ZodTypeAny, z } from 'astro/zod';
import * as S from './schemas';

const ROOT = join(process.cwd(), 'content');

// FIXTURES=1 swaps in sample data from content-fixtures/ so every state can be tested.
// Real builds never set it.
const FIXTURES = process.env.FIXTURES === '1';
const FIXROOT = join(process.cwd(), 'content-fixtures');

function load<T extends ZodTypeAny>(rel: string, schema: T): z.infer<T> {
  const fixture = join(FIXROOT, rel);
  const file = FIXTURES && existsSync(fixture) ? fixture : join(ROOT, rel);
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const res = schema.safeParse(raw);
  if (!res.success) {
    const msg = res.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Content error in content/${rel}\n${msg}`);
  }
  return res.data;
}

export const site = load('site.json', S.site);
// Copy files: no empty or placeholder text anywhere, and asking for a line that does not exist stops the build.
function strict(node: any, path: string): any {
  if (node === null || typeof node !== 'object') return node;
  const out: any = Array.isArray(node) ? node.map((v, i) => strict(v, `${path}[${i}]`)) : Object.fromEntries(Object.entries(node).map(([k, v]) => [k, strict(v, `${path}.${k}`)]));
  if (Array.isArray(out)) return out;
  return new Proxy(out, {
    get(o, k) {
      if (typeof k === 'string' && !(k in o) && k !== 'toJSON' && k !== 'then') throw new Error(`Missing text: ${path}.${k}`);
      return o[k as string];
    },
  });
}
export const labels = strict(load('labels.json', S.labels), 'content/labels.json');
export const pages = strict(load('pages.json', S.copy), 'content/pages.json');
export const club = load('club.json', S.club);
export const team = load('team.json', S.team);
export const identityTokens = JSON.parse(readFileSync(join(ROOT, 'tokens.identity.json'), 'utf8'));

export function loadEdition(year: number) {
  const d = `editions/${year}`;
  const edition = load(`${d}/edition.json`, S.edition);
  const theme = loadTheme(edition.themeKey);
  return {
    edition,
    theme,
    events: load(`${d}/events.json`, S.events).events.filter((e) => e.published),
    artists: load(`${d}/artists.json`, S.artists).artists.filter((a) => a.published),
    highlights: load(`${d}/highlights.json`, S.highlights).highlights.filter((h) => h.published),
    days: load(`${d}/days.json`, S.days).days,
    // Display settings only. The entries come from events.json.
    timeline: load(`${d}/timeline.json`, S.timeline),
    nautica: load(`${d}/nautica.json`, S.nautica),
    sponsors: load(`${d}/sponsors.json`, S.sponsors).sponsors.filter((s) => s.published && s.mouSigned),
    faq: load(`${d}/faq.json`, S.faq).faq,
    gallery: loadGallery(year),
  };
}

export function loadTheme(key: string) {
  return {
    key,
    tokens: JSON.parse(readFileSync(join(ROOT, 'themes', key, 'tokens.theme.json'), 'utf8')),
    labels: load(`themes/${key}/labels.json`, S.themeLabels),
  };
}

export function loadGallery(year: number) {
  return load(`editions/${year}/gallery.json`, S.gallery);
}

export const current = loadEdition(site.currentEdition);

// Albums are listed and built only once they hold a photo or the Nautica winners.
type Gallery = ReturnType<typeof loadGallery>;
export const photoCount = (g: Gallery) => g.photos.length + g.days.reduce((n, d) => n + d.photos.length, 0);
export const albumYears = readdirSync(join(ROOT, 'editions'))
  .map(Number)
  .filter((y) => { const g = loadGallery(y); return photoCount(g) > 0 || g.nautica !== null; })
  .sort((a, b) => b - a);

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
