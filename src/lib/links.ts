import { site, current, labels, fill } from './content';
import { computeStage } from './stage';

export const year = site.currentEdition;
const computed = computeStage(current.edition);
// A forced "open" stage still needs this year's Unstop link in edition.json.
export const stage = computed === 'open' && !current.edition.links.fest ? 'announced' : computed;

export const instagram = site.socials.find((s) => /instagram/i.test(s.label))!.url;

// Resolves "fest", "nautica" or "instagram" to a link. Without this year's Unstop link, registration points to Instagram.
export function target(t: string, ed = current.edition): { href: string; external: boolean } {
  if (t === 'fest' || t === 'nautica') {
    return { href: ed.links[t] ?? ed.links.fest ?? instagram, external: true };
  }
  if (t === 'instagram') return { href: instagram, external: true };
  return { href: fill(t, { year: ed.year }), external: false };
}

export function stageButton(ed = current.edition, st = stage) {
  const b = (labels.stageButton as any)[st];
  return { label: b.label as string, short: b.short as string, ...target(b.target, ed) };
}

// Nautica has its own Unstop page once registration is open. In every other stage it follows the main button.
export function nauticaButton() {
  return stage === 'open' ? { ...stageButton(), ...target('nautica') } : stageButton();
}

// One line of text to sit beside the button, true for the stage the site is in.
export const registerLine: string = labels.registerLine[stage];

// Label for a link to one competition.
export const eventLinkLabel = stage === 'open' ? 'Register for competitions on Unstop' : 'View on Unstop';

export const p = (path: string, y: number = year) => fill(path, { year: y });

// Menu items, same 7 as the wireframes. Empty pages show their own empty state.
export function navItems() {
  return (labels.nav as any[]).map((n) => ({ label: p(n.label), href: p(n.path) }));
}
