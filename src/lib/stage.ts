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
// "31 January"
export function formatDay(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}`;
}

// "29 to 31 January 2027"
export function formatRange(start: string, end: string): string {
  const from = start.slice(0, 7) === end.slice(0, 7) ? String(Number(start.slice(8))) : formatDay(start);
  return `${from} to ${formatDay(end)} ${end.slice(0, 4)}`;
}

// Which fest day is it (1-3) or null.
export function festDay(start: string, today = todayIST()): 1 | 2 | 3 | null {
  const diff = Math.round((Date.parse(today) - Date.parse(start)) / 864e5) + 1;
  return diff >= 1 && diff <= 3 ? (diff as 1 | 2 | 3) : null;
}
