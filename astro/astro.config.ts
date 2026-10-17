import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { rehypeCaseStudy } from './src/lib/rehype-case-study';

export default defineConfig({
  // Case study media lives in the Nuxt app's `public/`; share it rather than copy it.
  publicDir: '../public',
  trailingSlash: 'always',
  integrations: [react()],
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
