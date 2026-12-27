import { z } from 'astro/zod';

// Rule 9 and the no-placeholder rule: these strings may never ship.
const PLACEHOLDER = /(\bTBD\b|\bTODO\b|\bXXX\b|\[PLACEHOLDER|lorem ipsum)/i;
export const str = z.string().min(1).refine((s) => !PLACEHOLDER.test(s), {
  message: 'Placeholder text is not allowed in content. Use null and let the page show its empty state.',
});
const url = z.string().url().nullable();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// Images need alt text, always.
export const image = z.object({
  src: z.string().startsWith('/media/'),
  alt: str,
  credit: z.string().optional(),
});

export const site = z.object({
  name: str,
  institute: str,
  tagline: str,
  currentEdition: z.number().int(),
  contactEmail: z.string().email().nullable(),
  // Cloudflare Web Analytics site token. It is public by design. null loads no analytics at all.
  analyticsToken: z.string().regex(/^[0-9a-f]{32}$/).nullable(),
  socials: z.array(z.object({ label: str, url: z.string().url() })),
});

export const edition = z.object({
  year: z.number().int(),
  themeKey: str,
  dates: z.object({ start: isoDate, end: isoDate }),
  venue: str,
  stageDates: z.object({ announce: isoDate }),
  stageOverride: z.enum(['announced', 'open', 'live', 'over']).nullable(),
  links: z.object({ fest: url, nautica: url }),
  gateTimings: z.string().nullable(),
  entryNote: z.string().nullable(),
  lineupRevealed: z.boolean(),
  showCountdown: z.boolean().default(false),
});

const hhmm = z.string().regex(/^\d{2}:\d{2}$/).nullable().default(null);

export const events = z.object({
  events: z.array(
    z.object({
      id: str,
      name: str,
      club: str,
      category: z.string().nullable().default(null),
      clubLogo: image.nullable().default(null),
      day: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
      // Timeline fields. An event shows on the timeline once it has a day and a band.
      band: z.enum(['morning', 'afternoon', 'night']).nullable().default(null),
      order: z.number().int().default(0),
      status: z.enum(['announced', 'live', 'done']).default('announced'),
      // Only "event" is listed on the Events page. "highlight" and "artist" show on the timeline only.
      type: z.enum(['event', 'artist', 'highlight']).default('event'),
      start: hhmm,
      end: hhmm,
      result: z.string().nullable().default(null),
      venue: z.string().nullable().default(null),
      unstopUrl: z.string().url().nullable().default(null),
      posterUrl: z.string().startsWith('/media/').nullable().default(null),
      published: z.boolean().default(true),
    }),
  ),
});

const day = z.union([z.literal(1), z.literal(2), z.literal(3)]);
// What each day leads with. Days 1 and 2 lead with highlights, Day 3 with an artist. Change per year in days.json.
export const days = z.object({
  days: z.array(z.object({ n: day, focus: z.enum(['highlights', 'artist']) })).length(3),
});
export const highlights = z.object({
  highlights: z.array(
    z.object({
      id: str,
      day,
      title: str,
      line: str,
      tag: z.string().optional(),
      photo: image.nullable().default(null),
      published: z.boolean().default(true),
    }),
  ),
});

export const artists = z.object({
  artists: z.array(
    z.object({
      id: str,
      name: str,
      day: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      why: str,
      tag: z.string().optional(),
      headliner: z.boolean().default(false),
      photo: image.nullable().default(null),
      published: z.boolean().default(true),
    }),
  ),
});

export const nautica = z.object({
  stages: z.array(z.object({ n: z.number().int(), name: str, line: str })).length(3),
  prizeLine: z.string().nullable(),
});

export const sponsors = z.object({
  sponsors: z.array(
    z.object({
      id: str,
      name: str,
      logo: z.string().startsWith('/media/'),
      url: z.string().url().nullable(),
      days: z.array(z.union([z.literal(1), z.literal(2), z.literal(3)])).min(1),
      tier: z.string().optional(),
      order: z.number().default(0),
      mouSigned: z.boolean(),
      published: z.boolean().default(true),
    }),
  ),
});

// `night` puts the photo on the next edition's Showstoppers page too.
const galleryPhoto = image.extend({ night: z.boolean().optional() });

export const gallery = z.object({
  themeName: str,
  dates: z.string().nullable(),
  photographers: z.array(str),
  nautica: z.object({ winner: str, runnerUp: z.string().nullable(), photo: image.nullable() }).nullable(),
  // Photos whose day is not known. Photos with a known day go under days.
  photos: z.array(galleryPhoto).default([]),
  days: z.array(z.object({ n: z.number().int(), photos: z.array(galleryPhoto) })),
});

export const faq = z.object({
  faq: z.array(z.object({ group: str, question: str, answer: str })),
});

export const club = z.object({
  stats: z.array(z.object({ value: str, label: str, verified: z.boolean() })),
});

const person = z.object({ name: str, role: str.optional(), level: z.enum(['senior', 'junior']).optional(), photo: image.nullable().default(null), linkedin: z.string().url().optional() });
export const team = z.object({
  groupPhoto: image.nullable(),
  secretary: person.nullable(),
  jointSecretary: person.nullable().default(null),
  groups: z.array(z.object({ area: str, members: z.array(person) })),
});

export const themeLabels = z.object({
  themeName: str,
  tagline: str,
  heroKicker: str,
  dayNames: z.array(str).length(3),
  dayLabel: str,
  stageLabels: z.object({ announced: str, open: str, live: str, over: str }),
  nauticaRounds: z.array(str).length(3),
  eventsLabel: str,
  eventsEmpty: str,
  lineupLabel: str,
  notFound: z.object({ title: str, body: str }),
});

export const timeline = z.object({
  showSlots: z.boolean().default(true),
  emptyPerBand: z.number().int().min(0).max(3).default(1),
});

// Every line of copy: text, or lists and groups of text. Nothing empty, no placeholders.
type Copy = string | Copy[] | { [k: string]: Copy };
const line: z.ZodType<Copy> = z.lazy(() => z.union([str, z.array(line), z.record(z.string(), line)]));
export const copy = z.record(z.string(), line);

const stages = <T extends z.ZodTypeAny>(v: T) => z.object({ announced: v, open: v, live: v, over: v });
export const labels = z.object({
  nav: z.array(z.object({ label: str, path: str })).min(1),
  stageButton: stages(z.object({ label: str, short: str, target: str })),
  registerLine: stages(str),
  stageLine: stages(str),
  footer: z.record(z.string(), str),
  system: z.object({ notFound: z.object({ cta: str }) }),
  // Words that may be drawn in the handwritten face, one per heading.
  handWords: z.array(str),
});
