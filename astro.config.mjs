import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import smallPhotos from './src/integrations/small-photos.mjs';
import shortLinks from './src/integrations/short-links.mjs';

export default defineConfig({
  site: 'https://mdiimperium.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [smallPhotos(), shortLinks(), sitemap({ filter: (page) => !/\/(club\/team|gallery\/\d+|\d+\/artists)\/$/.test(page) })],
});
