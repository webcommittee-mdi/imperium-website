# Motion and design layer (current: street skin)

The street skin sits on top of everything below (see `src/styles/street.css`). Stickers and handwritten notes are overlays added by `StreetFx.astro` and fade out under the nav.

The look follows the C&D "Website Elements" brief: Cinema Black, Film White, Imperium Red, 5% Projector Gold. No violet. Bebas Neue display, DM Sans body, Space Mono labels. 2px corners. The site reads as a reel of film.

All colour, grain, timing and effect values come from `content/tokens.identity.json` (and the theme file). Do not hard-code them in CSS. The C&D layer lives in `src/styles/cd.css` and loads last, so the skin can change without touching page code.

## The moves

| Move | Where | Notes |
| --- | --- | --- |
| Countdown opener | Home, first visit per session | 3-2-1 leader, about 1.2 seconds, Skip button, Escape closes. Not shown on other pages |
| REC HUD | Every page, bottom right | Timecode and scene number. Hidden on phones |
| Viewfinder frame | Every page | Thin corner marks around the viewport |
| Lit hero | Home | Red-graded crowd photo, flicker, light sweep |
| Floating pill nav | Every page | Gets slimmer on scroll |
| Day reel | Home | Film strip with sprockets. It pins to the scroll once two days have highlights or an artist |
| Event rows and posters | Events, Home | Row hover wipe, floating poster with name, date, link |
| Stickers | Page heroes, Home, footer | Halftone art. Parallax, tilt, drag with a peel and drop. Fade out under the nav |
| Film-burn transition | Between pages | Short burn on internal links |
| End credits footer | Every page | Whole footer is one centred roll. Autoplays; hover, focus, tap or manual scroll holds it and it resumes after you move on; static under reduced motion; links stay live |

## Rules

- Every move has a reduced-motion version (static or off).
- No libraries, no custom cursor, no loader. Shared JS is one cached file, `src/scripts/site.js`. Loops stop off screen.
- Stickers never sit on text, buttons or the nav. Keep new ones out of those areas.
- Only real data in the credits: organiser, host, sponsors, team names and socials once published.
- Checks: `npm run check` (links, axe, layout from 320 to 1536px, motion off and on) must pass before merge.

## Waiting on C&D

Photos and event posters. The logo in `public/brand/` is the one to use.
