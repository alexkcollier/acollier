# Astro + React prototype

The redesigned site in progress: Astro 7 with React components. It shares the content repo, i18n strings and `public/` with the Nuxt app, and owns its stylesheets (`src/styles/`, forked from the Nuxt app's). See `docs/redesign/PLAN.md`.

```bash
cd astro
pnpm install
pnpm dev     # localhost:4321/work/schedio/ and /fr/projets/schedio/
pnpm build   # static output in dist/
pnpm check   # type check (.astro, .ts, .tsx)
pnpm test    # browser tests against the build (run pnpm build first)
pnpm eval    # real questions to the assistant, with checks on the answers
```

The tests use Playwright's Chromium: `pnpm exec playwright install chromium`. On WSL it also needs `sudo apt-get install -y libnss3 libnspr4`.

Content is read from `CONTENT_DIR` if set, else a sibling checkout of the content repo (`../acollier-content`), else the clone `@nuxt/content` caches under `../.data/`. A production build would clone the content repo itself.

## The assistant

`pnpm dev` also runs the Netlify functions in `../functions`, with the repo's `.env`. The chat needs:

- **A prompt.** `../prompts` holds `agent-prompt.md`, built by the content repo (`node scripts/build-prompt.mts`). Link it to a sibling checkout's `dist/`, or run `node scripts/fetch-prompts.js` from the repo root.
- **A model.** One of:
  - Gemini: `GEMINI_API_KEY`.
  - Ollama: `LOCAL_LLM_PROVIDER=ollama`, `OLLAMA_MODEL` and `OLLAMA_BASE_URL`. The full prompt is about 12,000 tokens and Ollama silently drops what doesn't fit, so start it with `OLLAMA_CONTEXT_LENGTH=16384`. For a small model, use the short prompt instead: `AGENT_PROMPT_PATH=astro/evals/short-prompt.md`.
  - Canned replies: `LOCAL_LLM_PROVIDER=mock`. The browser tests use these.

`pnpm eval` uses the same settings, so with Gemini it costs a little and adds to the logs.

## Layout

| Path                                | Role                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/content.config.ts`             | `work_en` / `work_fr` collections, same Zod schema as the Nuxt app                                |
| `src/pages/work/[slug].astro`       | English route (3-line shell)                                                                      |
| `src/pages/fr/projets/[slug].astro` | French route; English documents fill in where there's no French one                               |
| `src/components/CaseStudy.astro`    | The page: renders markdown, composes the React components                                         |
| `src/components/TheNavbar.astro`    | The floating pill; on case studies it carries `ReadingCompanion` (progress ring and section menu) |
| `src/components/ChatPanel.tsx`      | The persistent chat                                                                               |
| `src/lib/use-chat.ts`               | The conversation's state: asking, stopping, retrying, saving                                      |
| `src/lib/references.ts`             | Turns the assistant's `work:` and `page:` links into addresses                                    |
| `scripts/functions-server.mts`      | Runs the Netlify functions for `pnpm dev` and the tests                                           |
| `evals/`                            | Real questions for the assistant, and a short prompt for small models                             |
| `src/lib/rehype-case-study.ts`      | Heading anchors and the image lightbox, which `@nuxt/content` / `ProseImg` handled                |
| `src/lib/i18n.ts`                   | Typed `t()` over the Nuxt app's string tables                                                     |

## Not built yet

`@nuxt/image` resizing (images are served at full size).
