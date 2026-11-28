import { readFileSync } from 'node:fs';

import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { configDefaults } from 'vitest/config';

import { getPageTitle } from './src/lib/siteInfo.ts';
import { luxCssPlugin } from './vite/luxCssPlugin.js';
import { lvgApiPlugin } from './vite/lvgApiPlugin.js';
import { socialMetaPlugin } from './vite/socialMetaPlugin.js';
import { swaHeadersPlugin } from './vite/swaHeadersPlugin.js';

// The release number, shown in the stand-in band in front of the build. package.json is the one
// place it is bumped; the define applies to the dev server, the build and Vitest alike.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig(({ mode }) => {
  // VITE_SITE_URL is set by each deploy workflow and absent locally. The title and the
  // link-preview tags are written into index.html, so the tab is marked before any script runs
  // and crawlers, which run no script, see the right card.
  const siteUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL;
  const pageTitle = {
    name: 'environment-page-title',
    transformIndexHtml: (html) =>
      html.replace(
        /<title>([^<]*)<\/title>/,
        (_, title) => `<title>${getPageTitle(siteUrl, title)}</title>`
      ),
  };

  return {
    define: { __APP_VERSION__: JSON.stringify(version) },
    // lvgApiPlugin serves the LVG API on /api/ in the dev server only. It calls Operaton
    // itself, so the browser never talks to Operaton and no login reaches the bundle.
    // luxCssPlugin moves the LUX components' styles into a stylesheet, so the strict CSP holds.
    // swaHeadersPlugin gives `vite preview` the deployed sites' headers, including the CSP.
    // socialMetaPlugin writes the link-preview tags for this site, with its own social card.
    plugins: [
      react(),
      pageTitle,
      socialMetaPlugin(siteUrl),
      lvgApiPlugin(),
      luxCssPlugin(),
      swaHeadersPlugin(),
    ],
    test: {
      // The API has its own package, Node version and test run (`npm run test:api`).
      // e2e/ holds the Playwright walkthroughs, run by Playwright itself. scripts/ holds
      // self-contained Node script tests, run by `npm run test:scripts`.
      exclude: [...configDefaults.exclude, 'api/**', 'e2e/**', 'scripts/**'],
      setupFiles: ['src/test/setup.ts'],
    },
  };
});
