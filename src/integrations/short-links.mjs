// GitHub Pages ignores public/_redirects, so every rule in it also gets a small redirect page in dist.
// An address that already has a real page is left alone. Hosts that read _redirects keep using that file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const page = (to) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${to}">
<title>Imperium</title>
</head>
<body><main><h1>Imperium</h1><p><a href="${to}">Continue</a></p></main></body>
</html>
`;

export default function shortLinks() {
  return {
    name: 'short-links',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const rules = readFileSync(join(out, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
        let written = 0;
        for (const rule of rules) {
          const [from, to] = rule.split(/\s+/);
          const file = join(out, from, 'index.html');
          if (existsSync(file)) continue;
          mkdirSync(join(out, from), { recursive: true });
          writeFileSync(file, page(to));
          written++;
        }
        logger.info(`${written} short link pages written`);
      },
    },
  };
}
