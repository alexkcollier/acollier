import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import { spawn } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

/** A port nothing is using, so that several dev servers can run at once. */
const findFreePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer();

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;

      server.close(() => resolve(port));
    });
  });

const functionsPort = await findFreePort();
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

/**
 * Runs the Netlify functions beside `astro dev`, restarting them when they or
 * the prompt change. Requests are proxied to them below.
 */
const netlifyFunctions: AstroIntegration = {
  name: 'netlify-functions',
  hooks: {
    'astro:server:setup': ({ server }) => {
      const start = () =>
        spawn(
          process.execPath,
          [
            '--env-file-if-exists=.env',
            'astro/scripts/functions-server.mts',
            `--port=${functionsPort}`,
          ],
          {
            // The functions read `prompts/` from here.
            cwd: repoRoot,
            // The channel closes if this process dies, and the child with it.
            stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
          },
        );
      let child = start();

      const watched = ['functions', 'prompts'].map((dir) =>
        join(repoRoot, dir),
      );

      server.watcher.add(watched);
      server.watcher.on('change', (file) => {
        if (watched.some((dir) => file.startsWith(dir))) {
          child.once('exit', () => {
            child = start();
          });
          child.kill();
        }
      });
      server.httpServer?.once('close', () => child.kill());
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
  integrations: [react(), separateViteCache, netlifyFunctions],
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
      proxy: {
        '/.netlify/functions': `http://127.0.0.1:${functionsPort}`,
        '/api': `http://127.0.0.1:${functionsPort}`,
      },
    },
  },
});
