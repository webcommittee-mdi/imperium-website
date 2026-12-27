# New year reset

1. Copy `content/editions/2027` to `content/editions/2028`. Empty `events`, `artists`, `sponsors`. Set new dates, `themeKey`, `stageDates`.
2. Copy `content/themes/life-in-frames` to a new theme folder. Replace tokens and labels. The theme may only override the keys listed in its `overrides` block.
3. Set `currentEdition` in `content/site.json`.
4. In `src/pages/[year]/*.astro` the `getStaticPaths` already reads `currentEdition`. No template change is needed.
5. Keep the old year's `gallery.json`. The Gallery page shows every year that has photos, newest first.
   The edition count counts finished editions (25 before 2027): add one in `content/club.json` and `content/pages.json` (search "editions").
6. Update the short links in `public/_redirects`.
7. Run `npm run build && npm run check`.

If any step needs a template change, the theme is restructuring the site. Stop and rethink.
