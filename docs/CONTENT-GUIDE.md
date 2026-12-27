# Content guide (for non-developers)

Edit only files in `content/`. Never type placeholder text. If you do not have a value yet, use `null` and the page shows its empty state. The build refuses `TBD`, `TODO`, `XXX` and `[PLACEHOLDER`.

| I want to... | Edit | Notes |
| --- | --- | --- |
| Add an event | `content/editions/2027/events.json` | `day` is 1, 2, 3 or null (shows Day TBA). Add `band` (`morning`, `afternoon`, `night`) and it also shows on the timeline, with optional `start` and `end` like `09:30`. `posterUrl` stays null until a poster exists. `unstopUrl` is the event's own Unstop link. Set `published: false` to hold a draft. |
| Add a day highlight (Showstoppers page) | `editions/2027/highlights.json` | One entry per highlight: `day`, `title`, `line`. Which days lead with highlights or an artist: `days.json`. |
| Add an artist (Showstoppers page) | `editions/2027/artists.json` | One entry per artist: `name`, `day`, `why`. Set `lineupRevealed` to true in `edition.json` when the lineup goes public. |
| Add a sponsor | `editions/2027/sponsors.json` | Only after the MoU is signed: set `mouSigned: true`. Logo goes in `public/media/2027/` as `sponsor-<id>.webp`. `days` is a list like `[1, 2]`. |
| Add the Unstop links | `editions/2027/edition.json` `links` | `fest`, `nautica`. Until `fest` is set, every register button says "Follow for updates" and goes to Instagram. Setting it switches them to "Register for competitions on Unstop". |
| Force a stage | `edition.json` `stageOverride` | `announced`, `open`, `live`, `over` or `null`. |
| Set the contact email | `content/site.json` `contactEmail` | Shows in the footer and on the Sponsors page. |
| Turn on visitor counts | `content/site.json` `analyticsToken` | The token from Cloudflare Web Analytics (Manage site). No cookies. `null` means off. |
| Add team members | `scripts/import-team.mjs` | Rebuilds `content/team.json` and the photos from the form responses. Usage is at the top of the script. |
| Add gallery photos | `editions/<year>/gallery.json` | Every photo needs `alt` text. Use `photos` when the day is not known, or the day's own list. The year appears on the Gallery page once it has a photo or the Nautica winners. Two photos per row, so an even number looks best. Photos go in `public/media/<year>/`. |
| Show past nights on Showstoppers | last edition's `gallery.json` | Add `"night": true` to a photo. |
| Publish Nautica results | `editions/<year>/gallery.json` `nautica` | Winner, runner-up, optional photo. |
| Verify a stat | `content/club.json` `stats` | A stat shows only when `verified` is true. |
| Change page wording | `content/pages.json` | One key per string. A missing or empty line stops the build. |
| Change the theme words | `content/themes/<key>/labels.json` | Day names, stage names, Nautica round names. |

Images: WebP, longest side 1600 px, about 150 KB. Originals stay in Drive, not in this repo.
