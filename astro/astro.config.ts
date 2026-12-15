import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import react from '@astrojs/react';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import { rehypeCaseStudy } from './src/lib/rehype-case-study';

/**
 * `astro build` and `astro check` pre-bundle production React into the same
 * Vite cache `astro dev` reads, after which every island fails with
 * `_jsxDEV is not a function`. Give everything except dev its own cache.
 * https://github.com/fumtas1k/devtools/pull/769
 */
const separateViteCache: AstroIntegration = {
  name: 'separate-vite-cache',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      if (command !== 'dev') {
        updateConfig({ vite: { cacheDir: 'node_modules/.vite-build' } });
      }
    },
  },
};

export default defineConfig({
  // Case study media lives in the Nuxt app's `public/`; share it rather than copy it.
  publicDir: '../public',
  // Pages build to `slug/index.html` either way; 'ignore' just stops dev
  // from 404ing on a URL typed without the slash.
  trailingSlash: 'ignore',
  // The site's own navbar sits at the bottom centre.
  devToolbar: { enabled: true, placement: 'bottom-left' },
  integrations: [react(), separateViteCache],
  markdown: {
    processor: unified({
      // Heading ids must exist before the anchors that link to them.
      rehypePlugins: [rehypeHeadingIds, rehypeCaseStudy],
    }),
  },
  vite: {
    server: {
      // Global stylesheets and i18n strings are imported from the Nuxt app.
      fs: { allow: ['..'] },
    },
  },
});
