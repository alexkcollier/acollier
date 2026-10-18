# Astro + React prototype

One page type from the Nuxt site, the case study, rebuilt in Astro 7 with React components, to evaluate a migration. It builds from the same content repo, global CSS, i18n strings and `public/` as the Nuxt app.

```bash
cd astro
pnpm install
pnpm dev     # localhost:4321/work/schedio/ and /fr/projets/schedio/
pnpm build   # static output in dist/
pnpm check   # type check (.astro, .ts, .tsx)
pnpm test    # browser tests against the build (run pnpm build first)
```

The tests use Playwright's Chromium (`pnpm exec playwright install chromium`). On WSL without root, Chromium is missing `libnss3` and `libnspr4`: unpack them with `apt-get download libnss3 libnspr4` and `dpkg -x`, then point `LD_LIBRARY_PATH` at the extracted `usr/lib/x86_64-linux-gnu`.

Content is read from `CONTENT_DIR`, which defaults to the clone `@nuxt/content` caches under `../.data/`, so run the Nuxt app once first. A production build would clone the content repo itself.

## Layout

| Path                                | Role                                                                               |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `src/content.config.ts`             | `work_en` / `work_fr` collections, same Zod schema as the Nuxt app                 |
| `src/pages/work/[slug].astro`       | English route (3-line shell)                                                       |
| `src/pages/fr/projets/[slug].astro` | French route; English documents fill in where there's no French one                |
| `src/components/CaseStudy.astro`    | The page: renders markdown, composes the React components                          |
| `src/components/*.tsx`              | `ToolsList` (static), `WorkToc` and `TheReadingProgress` (hydrated islands)        |
| `src/lib/rehype-case-study.ts`      | Heading anchors and the image lightbox, which `@nuxt/content` / `ProseImg` handled |
| `src/lib/i18n.ts`                   | Typed `t()` over the Nuxt app's string tables                                      |

## Not ported

Navbar, chat sidebar, colour switcher, the mobile TOC sheet, `@nuxt/image` resizing (images are served at full size), page transitions, and the `/work/` index.
