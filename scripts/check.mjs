// Post-build checks: internal links resolve, every file a page asks for loads, every image shows, the phone menu opens and closes,
// axe finds no accessibility violations, layout holds from 320 to 1536px with motion off and on.
// Usage: node scripts/check.mjs [distDir] [base]   (needs Chrome; set CHROME_PATH if not at the default)
// base is the folder the site is served from, / by default. The preview copy is checked from a subfolder, as its host does.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import puppeteer from 'puppeteer-core';

const dist = resolve(process.argv[2] ?? 'dist');
const base = process.argv[3] ?? '/';
const axeSrc = readFileSync(join(process.cwd(), 'node_modules/axe-core/axe.min.js'), 'utf8');
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
let failed = 0;

// 1. internal links
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
    const p = m[1];
    if (p.startsWith('//')) continue;
    const ok = base === '/' && (existsSync(join(dist, p)) || existsSync(join(dist, p, 'index.html')));
    if (!ok) { console.error(`BROKEN LINK ${p} in ${f.replace(dist, '')}`); failed++; }
  }
}

// 2. axe, via a tiny static server
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  let file = join(dist, p.startsWith(base) ? p.slice(base.length) : '404.html');
  if (!p.startsWith(base)) res.statusCode = 404;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.statusCode = 404; file = join(dist, '404.html'); }
  res.setHeader('content-type', types[file.split('.').pop()] ?? 'application/octet-stream');
  res.end(readFileSync(file));
}).listen(0); // any free port, so two checks can run at once

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: true });
const open = async (route, width, motion) => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.error(`SCRIPT ERROR ${route}: ${e.message}`); failed++; });
  page.on('response', (r) => { if (r.status() >= 400) { console.error(`MISSING FILE ${route}: ${new URL(r.url()).pathname}`); failed++; } });
  await page.setViewport({ width, height: 900 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]);
  await page.evaluateOnNewDocument(() => sessionStorage.setItem('imperium-opener', '1'));
  await page.goto(`http://localhost:${server.address().port}${route}`, { waitUntil: 'load' });
  return page;
};
// Runs in the page. Sideways scroll, a menu that wraps, a headline whose full stop fell onto its own line.
const layoutProblems = () => {
  const out = [];
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top / 8))).size; };
  const extra = document.documentElement.scrollWidth - innerWidth;
  if (extra > 1) out.push(`sideways scroll of ${extra}px`);
  if (innerWidth > 1240) for (const a of document.querySelectorAll('.nav a')) if (lines(a) > 1) out.push(`menu item wraps: ${a.textContent}`);
  for (const n of document.querySelectorAll('.nw')) if (n.offsetHeight > parseFloat(getComputedStyle(n).fontSize) * 1.9) out.push(`split word: ${n.textContent}`);
  return out;
};
// Runs in the page. A page in the menu is an end point: its content must not lead to another page of this site.
// Jumps within the page, outside links and the main stage button are fine. Home and 404 are not in the menu.
const subLinks = () => {
  const menu = [...document.querySelectorAll('.nav .link')].map((a) => a.pathname);
  if (!menu.includes(location.pathname)) return [];
  const button = document.querySelector('.nav .btn').href;
  return [...document.querySelectorAll('main a[href]')]
    .filter((a) => a.origin === location.origin && a.pathname !== location.pathname && a.href !== button)
    .map((a) => `${a.textContent.trim().replace(/\s+/g, ' ')} -> ${a.pathname}`);
};
// Runs in the page. Loads every image, also the ones far down the page, and the full photos the viewer opens.
const brokenImages = async () => {
  const width = (img) => img.decode().then(() => img.naturalWidth, () => 0);
  const onPage = [...document.images].filter((i) => i.hasAttribute('src') || i.srcset);
  for (const i of onPage) i.loading = 'eager';
  const full = [...document.querySelectorAll('[data-full]')].map((b) => Object.assign(new Image(), { src: b.dataset.full }));
  const all = [...onPage, ...full];
  const widths = await Promise.all(all.map(width));
  return [...new Set(all.filter((_, n) => !widths[n]).map((i) => i.currentSrc || i.src))];
};
// Phone menu: a tap opens it with every link on screen, Escape closes it.
const menuProblem = async (page) => {
  const state = () => page.evaluate(() => {
    const links = [...document.querySelectorAll('.nav a')];
    const onTop = (a) => { const r = a.getBoundingClientRect(); return r.width > 0 && a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); };
    return { visible: links.filter(onTop).length, total: links.length };
  });
  await page.click('.menu-toggle');
  const open = await state();
  if (open.visible < open.total) return `menu button shows ${open.visible} of ${open.total} links`;
  await page.keyboard.press('Escape');
  return (await state()).visible ? 'menu does not close on Escape' : null;
};
for (const f of htmlFiles) {
  if (readFileSync(f, 'utf8').includes('http-equiv="refresh"')) continue; // redirect stub
  const route = base + f.replace(dist, '').replace(/^\//, '').replace(/index\.html$/, '');
  // Accessibility and sideways scroll on the settled page: motion off, so mid-animation opacity cannot skew contrast.
  for (const width of [1440, 390]) {
    const page = await open(route, width, 'reduce');
    if (width === 390) { const p = await menuProblem(page); if (p) { console.error(`MENU ${route}: ${p}`); failed++; } }
    if (width === 1440) for (const l of await page.evaluate(subLinks)) { console.error(`SUBLINK ${route}: ${l}`); failed++; }
    for (const src of await page.evaluate(brokenImages)) { console.error(`BROKEN IMAGE ${route} at ${width}px: ${src}`); failed++; }
    await page.evaluate(axeSrc);
    const r = await page.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
    for (const v of r.violations) { console.error(`A11Y ${v.id} (${v.impact}) ${route} at ${width}px: ${v.nodes.length} node(s)\n   ${v.nodes[0].html.slice(0, 140)}`); failed++; }
    await page.close();
  }
  // Layout at the widths between phone and desktop, then again with motion on.
  for (const motion of ['reduce', 'no-preference']) {
    const page = await open(route, 1440, motion);
    for (const width of motion === 'reduce' ? [1536, 1440, 1241, 1200, 1024, 901, 768, 641, 390, 320] : [1440, 768, 390]) {
      await page.setViewport({ width, height: 900 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 60)));
      for (const p of await page.evaluate(layoutProblems)) { console.error(`LAYOUT ${p} ${route} at ${width}px, motion ${motion === 'reduce' ? 'off' : 'on'}`); failed++; }
    }
    await page.close();
  }
}
await browser.close(); server.close();
console.log(failed ? `\n${failed} problem(s)` : `\nAll ${htmlFiles.length} pages passed link, image, accessibility and layout checks`);
process.exit(failed ? 1 : 0);
