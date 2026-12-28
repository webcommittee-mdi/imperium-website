# Imperium website

Static site for Imperium, the MDI Gurgaon club and annual fest (mdiimperium.com).
Astro, plain HTML out, no backend, no forms, no logins. Competition registration and payments live on Unstop. Attending the fest is handled on a separate platform, so this site gives no details on it.

## Folder map

```
content/                 EVERYTHING that gets edited, as JSON. No code here.
  site.json              name, email, socials, analytics token
  pages.json             copy for every page
  labels.json            menu, buttons and lines per stage, footer, handwritten words
  team.json              the team
  tokens.identity.json   Imperium identity: colours, fonts (constant every year)
  themes/<theme>/        this year's skin: accent colour, display font, day names, Nautica round names
  editions/<year>/       this year's data: edition (dates, stage, links), days, highlights, events, artists, sponsors, nautica, faq, gallery
src/                     code only
  pages/                 one file per page (Home, Imperium 2027, Events, Nautica, Showstoppers, Sponsors, Gallery, Club, Team, 404)
  components/            Header, Footer, PageHero, Days, Intro, ...
  lib/                   content loading, stage logic, links, tokens
  scripts/               site.js, the behaviour shared by every page
  integrations/          small-photos.mjs, makes the phone-size copy of every photo during the build
  styles/                global, digital skin, motion, interactive, and cd.css (the C&D design layer, loads last)
public/                  files served as is: favicon, share image, robots, _redirects, _headers, brand/ (logo and stickers), media/ (photos)
content-fixtures/        sample data to test every page state (never shipped)
scripts/                 link, accessibility and overflow checks; preview helper
docs/                    how to run it (see below)
.github/workflows/       publish.yml: checks every PR, publishes to GitHub Pages on merge and daily, so the stage flips by itself
```

## Skin

The site wears the **street skin**: Bebas, DM Sans and Space Mono, with one handwritten face (Permanent Marker, always in capitals) sprinkled on a few words, numerals and notes. It is a look only. All of it lives in `src/styles/street.css`, `src/components/StreetFx.astro` and the `street` class on `<html>` in `Base.astro`. The handwritten face is one CSS variable: edit `--hand` in `street.css`.

**Section tones.** A section picks its background with `data-tone="dark|charcoal|burgundy|light"` (no attribute means dark). Colours are tokens in `content/tokens.identity.json` (`film`, `ink-on-film`, `muted-on-film`, `accent-on-film`, and so on) and the rules live in `src/styles/tones.css`. The `Intro` and `Album` components take a `tone` prop. Light tone is Vintage Cream (#DCCBAA). Rules: ink text, red only for large words (3.3:1) and fills, no gold, muted text #454545 at 16px and up.

## Where do I change X?

| I want to... | Edit |
| --- | --- |
| Change wording on a page | `content/pages.json` |
| Add events, Showstoppers (day highlights and artists) or sponsors | `content/editions/2027/events.json`, `highlights.json`, `artists.json`, `sponsors.json` |
| Open registration | `content/editions/2027/edition.json`: set `links.fest`. Until then buttons say "Follow for updates" and go to Instagram |
| Change a button for one stage | `content/labels.json` `stageButton` and `registerLine` |
| Choose the handwritten words | `content/labels.json` `handWords` |
| Change colours or fonts | `content/tokens.identity.json` and `content/themes/life-in-frames/tokens.theme.json` (C&D palette and fonts, no violet) |
| Force a stage (Coming Soon, Now Casting, Rolling, That's a Wrap) | `edition.json` `stageOverride` |
| Turn the countdown on | `edition.json` `showCountdown: true` |
| Start a new year | `docs/NEW-YEAR.md` |

The build fails on missing, empty or placeholder text, and on data of the wrong shape.

## Run it

```
npm install          # Node 22.23.4 or newer
npm run dev          # http://localhost:4321
npm run build        # builds to dist/
npm run types        # type check
npm run check        # after build: broken links and images, accessibility (axe), layout from 320 to 1536px
npm run build:fixtures && npm run check:fixtures   # every page state, with sample data
npm run preview:relative                           # a copy in ../preview that works from any folder, checked the same way
```

`npm run check` needs Chrome. Set `CHROME_PATH` if it is not at `/usr/bin/google-chrome`.

## How to contribute

1. Branch from `main`. Never commit to `main` directly.
2. Make one kind of change per commit, and say what it does in the subject line.
3. Wording and data go in `content/`, never in a template. Colours and timing come from the token files.
4. Remove what your change leaves unused: copy lines, schema fields, styles.
5. Run `npm run types`, `npm run build` and `npm run check`, plus the fixture pair if you touched a template.
6. Open a pull request. Merge when the checks pass.

## Rules that shape the code

- One site every year: club pages stay, the fest lives under `/<year>/`.
- Imperium identity first. A theme decorates and renames, it never adds, removes or reorders pages.
- Fest dates come from `edition.json`; a single day's date shows once `date` is set for it in `days.json`. Update the written dates in `pages.json` to match.
- A page in the menu is an end point: its content never links on to another page of the site. Home may link to menu pages. `npm run check` enforces this.
- A script never holds the address of an image or other file. Put the address in the HTML and let the script read it, so the site also works from a folder. `npm run preview:relative` enforces this.
- No event categories, no "Notify me", no forms.
- Empty things stay hidden: no blank sponsor slots, empty albums or zero counters. One line says what is coming.
- Photos on the page (hero, day frames, club) go through `scripts/grade-photos.py`. Gallery photos keep their own colour. Give a replaced photo a new file name, so visitors get it at once (browsers keep a photo for 10 minutes). Add only the full photo: the build makes the phone size, and `photoSrcset` in `src/lib/photos.ts` puts it on the page.

## Docs

- `docs/MOTION.md` the current design and motion layer, and what still waits on C&D
- `docs/CONTENT-GUIDE.md` which file to edit for each kind of change
- `docs/BATCH-CHECKLIST.md` how a content batch goes live
- `docs/NEW-YEAR.md` the yearly reset
- `docs/HANDOVER.md` start here to host the site: build, go-live steps, host rules, accounts
- `docs/adr/` why the big choices were made
