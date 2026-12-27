import { current, fill } from './content';

export type Frame = {
  slot: boolean; id: string; n: number; name: string | null; club: string | null;
  status: 'slot' | 'announced' | 'live' | 'done'; type: string; start: string | null; end: string | null;
  venue: string | null; url: string | null; result: string | null; band: string; startISO: string | null; endISO: string | null;
};
const BANDS = ['morning', 'afternoon', 'night'] as const;
export const bandLabels: Record<string, string> = { morning: 'Morning', afternoon: 'Afternoon', night: 'Night' };

// Event times are HH:MM India time. The day date comes from edition.dates (internal only, never printed).
function iso(day: number, hm: string | null) {
  if (!hm) return null;
  const base = new Date(current.edition.dates.start + 'T00:00:00+05:30');
  base.setUTCDate(base.getUTCDate() + day - 1);
  const ymd = new Date(base.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
  return `${ymd}T${hm}:00+05:30`;
}
export function buildTimeline() {
  const tl = current.timeline;
  const entries = current.events.filter((e) => e.day !== null && e.band !== null);
  let n = 0;
  const days = [1, 2, 3].map((d) => {
    const bands = BANDS.map((b) => {
      const es = entries.filter((e) => e.day === d && e.band === b).sort((a, z) => a.order - z.order);
      const frames: Frame[] = es.map((e) => ({ slot: false, id: e.id, n: ++n, name: e.name, club: e.club, status: e.status, type: e.type, start: e.start, end: e.end, venue: e.venue, url: e.unstopUrl, result: e.result, band: b, startISO: iso(d, e.start), endISO: iso(d, e.end) }));
      if (tl.showSlots && es.length === 0) for (let i = 0; i < tl.emptyPerBand; i++) frames.push({ slot: true, id: `slot-${d}-${b}-${i}`, n: ++n, name: null, club: null, status: 'slot', type: 'event', start: null, end: null, venue: null, url: null, result: null, band: b, startISO: null, endISO: null });
      return { key: b, label: bandLabels[b], frames };
    });
    const all = bands.flatMap((b) => b.frames);
    const real = all.filter((f) => !f.slot);
    return { n: d, name: current.theme.labels.dayNames[d - 1], bands, all, announced: real.length, wrapped: real.filter((f) => f.status === 'done').length, live: real.some((f) => f.status === 'live') };
  });
  const all = days.flatMap((d) => d.all);
  const cnt = (s: string) => all.filter((f) => f.status === s).length;
  const live = all.filter((f) => f.status === 'live');
  const next = all.find((f) => f.status === 'announced');
  const anyReal = all.some((f) => !f.slot);
  const doneAll = anyReal && all.filter((f) => !f.slot).every((f) => f.status === 'done');
  let now: [string, string];
  if (doneAll) now = ["That's a wrap", 'Thank you for three days. Photos soon.'];
  else if (live.length) now = ['Rolling now', live.map((f) => f.name).join(' \u00b7 ')];
  else if (next) now = ['Next up', next.name!];
  else now = ['Coming soon', 'Announcements go up on Instagram first.'];
  // today = the day with a live event, else the first day that still has something announced
  const today = days.find((d) => d.live) ?? days.find((d) => d.all.some((f) => f.status === 'announced')) ?? null;
  return { days, all, counts: { slot: cnt('slot'), announced: cnt('announced'), live: cnt('live'), done: cnt('done') }, now, hasLive: live.length > 0, today, anyReal };
}
export { fill };
