# Astro + React prototype

The redesigned site in progress: Astro 7 with React components. It shares the content repo, i18n strings and `public/` with the Nuxt app, and owns its stylesheets (`src/styles/`, forked from the Nuxt app's). See `docs/redesign/PLAN.md`.

```bash
cd astro
pnpm install
pnpm dev     # localhost:4321/work/schedio/ and /fr/projets/schedio/
pnpm build   # static output in dist/
pnpm check   # type check (.astro, .ts, .tsx)
pnpm test    # browser tests against the build (run pnpm build first)
```

The tests use Playwright's Chromium: `pnpm exec playwright install chromium`. On WSL it also needs `sudo apt-get install -y libnss3 libnspr4`.

Content is read from `CONTENT_DIR` if set, else a sibling checkout of the content repo (`../acollier-content`), else the clone `@nuxt/content` caches under `../.data/`. A production build would clone the content repo itself.

## Layout

| Path                                | Role                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/content.config.ts`             | `work_en` / `work_fr` collections, same Zod schema as the Nuxt app                                |
| `src/pages/work/[slug].astro`       | English route (3-line shell)                                                                      |
| `src/pages/fr/projets/[slug].astro` | French route; English documents fill in where there's no French one                               |
| `src/components/CaseStudy.astro`    | The page: renders markdown, composes the React components                                         |
| `src/components/TheNavbar.astro`    | The floating pill; on case studies it carries `ReadingCompanion` (progress ring and section menu) |
| `src/components/ChatPanel.tsx`      | The persistent chat (spike: mock agent in `src/lib/mock-agent.ts`)                                |
| `src/lib/rehype-case-study.ts`      | Heading anchors and the image lightbox, which `@nuxt/content` / `ProseImg` handled                |
| `src/lib/i18n.ts`                   | Typed `t()` over the Nuxt app's string tables                                                     |

## Not built yet

Home, the work index, About, the real chat, `@nuxt/image` resizing (images are served at full size).
