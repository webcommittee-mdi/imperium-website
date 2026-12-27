# Handover: hosting and accounts

For the team that hosts the site. It is a static Astro site: no server code, no database, no logins and no environment variables needed to build.

## Build from a clean clone

Needs Node 22.23.4 or newer (`.nvmrc` pins the major version).

```
git clone <repository url> imperium && cd imperium
npm ci
npm run build        # output in dist/
```

Optional checks (need Chrome; set `CHROME_PATH` if it is not at `/usr/bin/google-chrome`): `npm run types`, `npm run check`.

## Host: GitHub Pages

`.github/workflows/publish.yml` builds `main` and publishes `dist` on every merge, and again every day at 00:05 IST so the site moves to Live and Over on the fest dates.

A private repository needs a paid GitHub plan for Pages (Pro for a personal account, Team for an organisation). The published site is public either way.

## Go live (repository owner)

1. Settings, Pages: set Source to **GitHub Actions**.
2. Same screen: set Custom domain to `mdiimperium.com` and save. No `CNAME` file is needed.
3. At the domain's DNS provider, remove the old site's records for `@` and `www`, then add the records below. Leave mail records (`MX`, `TXT`) alone.
4. Settings, Secrets and variables, Actions, Variables: add `SITE_LIVE` = `true`. Then run Actions, Publish website, "Run workflow".
5. When the certificate is ready (up to 24 hours), tick **Enforce HTTPS** in Settings, Pages.
6. Run the checks in "Check after going live" below.

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `webcommittee-mdi.github.io` |

If the repository moves to another account, change the `CNAME` value to match. Also verify the domain (account Settings, Pages, "Add a domain") so nobody else can claim it on GitHub.

Before the domain is connected, the site is published at `https://webcommittee-mdi.github.io/imperium-website/`. After you set the custom domain, run Actions, Publish website, "Run workflow" once, so the site is rebuilt for the root of the domain.

To roll back, revert the pull request that caused the problem. The merge of the revert redeploys.

## Content still to add

| What | Where |
| --- | --- |
| Unstop links (switches the buttons to registration) | `content/editions/2027/edition.json` `links.fest`, `links.nautica` |
| Visitor analytics token (Cloudflare Web Analytics, free, no cookies) | `content/site.json` `analyticsToken` |
| Events, artists, sponsors | see `docs/CONTENT-GUIDE.md` |

## Accounts

Use the club email for every account. At each yearly handover, add the incoming secretary as owner and remove the outgoing one.

| Account | Holder | Recovery email | Notes |
| --- | --- | --- | --- |
| GitHub (repository) | Personal account for now | | Move to a club-owned organisation |
| Domain registrar | | | Renewal date: |
| Hosting | GitHub Pages, same account as the repository | | |
| Search Console | | | Submit `https://mdiimperium.com/sitemap-index.xml` |
| Cloudflare Web Analytics | | | |
| Club email | | | imperium@mdi.ac.in |

## What GitHub Pages does differently

- It ignores `public/_redirects`. The build writes a redirect page for each rule instead (`src/integrations/short-links.mjs`), so short links like `/register` still work. Keep editing `_redirects`.
- It ignores `public/_headers`. The custom security and cache headers in that file are not sent, and Pages sets its own short cache time. The file stays for a host that reads it (Cloudflare Pages, Netlify).

### Check after going live

```
curl -sI https://mdiimperium.com/ | head -1
curl -sI http://mdiimperium.com/ | grep -i location
curl -s https://mdiimperium.com/register/ | grep -i refresh
```

Expect `200`, then an `https://` address, then `/2027/#register`.
