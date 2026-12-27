// Builds content/team.json and public/media/2027/team/ from the team form responses.
//   node scripts/import-team.mjs --csv responses.csv --photos ./photos --secretary "Name" --joint "Name"
// The CSV holds roll numbers, so keep it and the photo originals outside the repo.
// Photos are matched by the " - Full Name.ext" suffix that Google Forms adds to uploads.
// Framing per person lives in scripts/team-crops.json as fractions of the upright photo.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, parse } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: args } = parseArgs({
  options: { csv: { type: 'string' }, photos: { type: 'string' }, secretary: { type: 'string' }, joint: { type: 'string' } },
});
if (!args.csv || !args.photos) throw new Error('Usage: --csv <file> --photos <dir> [--secretary <name>] [--joint <name>]');

const ORDER = ['Marketing', 'Sponsorship', 'Nautica', 'Event Management', 'Creativity and Design'];
const vertical = (v) => {
  const s = v.toLowerCase();
  if (s.includes('market')) return 'Marketing';
  if (s.includes('spons')) return 'Sponsorship';
  if (s.includes('nautica')) return 'Nautica';
  if (s.includes('event') || s.trim() === 'em') return 'Event Management';
  if (s.includes('creativ') || ['c&d', 'cnd'].includes(s.replace(/\s/g, ''))) return 'Creativity and Design';
  return null;
};

function csv(text) {
  const rows = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

// Change these each year.
const LEVELS = { 25: 'senior', 26: 'junior' };

const clean = (s) => s.replace(/\s+/g, ' ').trim();
const slug = (s) => clean(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const linkedin = (u) => {
  const handle = u.match(/linkedin\.com\/in\/([^/?#\s]+)/i)?.[1];
  return handle ? `https://www.linkedin.com/in/${handle}` : undefined;
};

// One entry per person: a later response replaces an earlier one.
const people = new Map();
for (const r of csv(readFileSync(args.csv, 'utf8'))) {
  const name = clean(r['Full name']);
  if (!name) continue;
  people.set(slug(name), {
    name,
    // The first two digits of the roll number are the intake year.
    level: LEVELS[r['MDI ID (roll number)']?.slice(0, 2)],
    area: vertical(r['Vertical in Imperium'] ?? ''),
    linkedin: linkedin(r['LinkedIn profile URL'] ?? ''),
  });
}
for (const name of [args.secretary, args.joint]) {
  if (name && !people.has(slug(name))) people.set(slug(name), { name: clean(name), area: null });
}

// Later files of the same person win, so remove superseded uploads from the folder first.
const photos = new Map();
for (const file of readdirSync(args.photos).sort()) {
  const base = parse(file).name;
  photos.set(slug(base.slice(base.lastIndexOf(' - ') + (base.includes(' - ') ? 3 : 0))), join(args.photos, file));
}

const crops = JSON.parse(readFileSync(new URL('./team-crops.json', import.meta.url), 'utf8'));
const out = 'public/media/2027/team';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

async function photo(key, name) {
  const file = photos.get(key);
  if (!file) { console.warn(`No photo: ${name}`); return null; }
  const upright = await sharp(file).rotate().toBuffer();
  const { width: W, height: H } = await sharp(upright).metadata();
  let img = sharp(upright);
  const c = crops[key];
  if (c) {
    const head = (c.chin - c.top) * H;
    const side = Math.round(Math.min(W, H, Math.max(480, head * 2.1)));
    const left = Math.round(Math.min(Math.max(c.x * W - side / 2, 0), W - side));
    const top = Math.round(Math.min(Math.max(c.top * H - side * 0.14, 0), H - side));
    img = img.extract({ left, top, width: side, height: side }).resize(640, 640);
  } else {
    console.warn(`Auto crop, check it: ${name}`);
    img = img.resize(640, 640, { fit: 'cover', position: sharp.strategy.attention });
  }
  // sharp drops metadata (including location) unless asked to keep it.
  await img.webp({ quality: 80 }).toFile(join(out, `${key}.webp`));
  return { src: `/media/2027/team/${key}.webp`, alt: name };
}

async function entry([key, p], role) {
  if (!role && !p.level) console.warn(`Unknown batch: ${p.name}`);
  return { name: p.name, ...(role ? { role } : p.level && { level: p.level }), photo: await photo(key, p.name), ...(p.linkedin && { linkedin: p.linkedin }) };
}
async function officer(name, role) {
  if (!name) return null;
  const key = slug(name);
  const p = people.get(key);
  people.delete(key);
  return entry([key, p], role);
}

const rank = (p) => (p.level === 'senior' ? 0 : p.level === 'junior' ? 1 : 2);
const current = JSON.parse(readFileSync('content/team.json', 'utf8'));
const secretary = await officer(args.secretary, 'Secretary');
const jointSecretary = await officer(args.joint, 'Joint Secretary');
const groups = [];
for (const area of ORDER) {
  const members = [...people].filter(([, p]) => p.area === area)
    .sort(([, a], [, b]) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  if (members.length) groups.push({ area, members: await Promise.all(members.map((m) => entry(m))) });
}
for (const [, p] of people) if (!p.area) console.warn(`No vertical, left out: ${p.name}`);

writeFileSync('content/team.json', JSON.stringify({ ...current, secretary, jointSecretary, groups }, null, 2) + '\n');
console.log(`Wrote ${groups.reduce((n, g) => n + g.members.length, 0)} members in ${groups.length} verticals`);
