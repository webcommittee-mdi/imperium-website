// Works out Announced / Open / Live / Over: Live and Over from the fest dates (India time), Open from the Unstop link.
export type Stage = 'announced' | 'open' | 'live' | 'over';

export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now); // YYYY-MM-DD
}

export function computeStage(
  e: { dates: { start: string; end: string }; links: { fest: string | null }; stageOverride: Stage | null },
  today = todayIST(),
): Stage {
  if (e.stageOverride) return e.stageOverride;
  if (today > e.dates.end) return 'over';
  if (today >= e.dates.start) return 'live';
  if (e.links.fest) return 'open';
  return 'announced';
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// No exact dates are printed on the site. "End of January 2027" until the dates are confirmed for public use.
export function formatRange(start: string, _end?: string): string {
  const [y, m, d] = start.split('-').map(Number);
  const part = d >= 21 ? 'End of' : d <= 10 ? 'Start of' : 'Mid';
  return `${part} ${MONTH_NAMES[m - 1]} ${y}`;
}

// Which fest day is it (1-3) or null.
export function festDay(start: string, today = todayIST()): 1 | 2 | 3 | null {
  const diff = Math.round((Date.parse(today) - Date.parse(start)) / 864e5) + 1;
  return diff >= 1 && diff <= 3 ? (diff as 1 | 2 | 3) : null;
}
