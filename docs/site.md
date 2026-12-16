# The site

Astro 7 with React components. Static files are in `public/`, the Netlify functions in `functions/`, and the content in a separate repo. See [`redesign/PLAN.md`](./redesign/PLAN.md) for what's left.

```bash
pnpm install
pnpm dev     # localhost:4321/work/schedio/ and /fr/projets/schedio/
pnpm build   # static output in dist/
pnpm check   # type check (.astro, .ts, .tsx)
pnpm test    # browser tests against the build (run pnpm build first)
pnpm eval    # real questions to the assistant, with checks on the answers
```

The tests use Playwright's Chromium: `pnpm exec playwright install chromium`. On WSL it also needs `sudo apt-get install -y libnss3 libnspr4`.

Content is read from `CONTENT_DIR` if set, else a sibling checkout of the content repo (`../acollier-content`), else the clone that `node scripts/fetch-content.js` makes in `.data/content-repo`. Netlify builds from that clone (`netlify.toml`).

## The assistant

`pnpm dev` also runs the Netlify functions in `functions/`, with the variables in `.env`. The chat needs:

- **A prompt.** `prompts/` holds `agent-prompt.md`, built by the content repo (`node scripts/build-prompt.mts`). Link it to a sibling checkout's `dist/`, or run `node scripts/fetch-content.js`.
- **A model.** One of:
  - Gemini: `GEMINI_API_KEY`.
  - Ollama: `LOCAL_LLM_PROVIDER=ollama`, `OLLAMA_MODEL` and `OLLAMA_BASE_URL`. The full prompt is about 12,000 tokens and Ollama silently drops what doesn't fit, so start it with `OLLAMA_CONTEXT_LENGTH=16384`. For a small model, use the short prompt instead: `AGENT_PROMPT_PATH=evals/short-prompt.md`.
  - Canned replies: `LOCAL_LLM_PROVIDER=mock`. The browser tests use these.

`pnpm eval` uses the same settings, so with Gemini it costs a little and adds to the logs.

## Layout

| Path                                | Role                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/content.config.ts`             | `work_en` / `work_fr` collections                                                                 |
| `src/pages/work/[slug].astro`       | English route (3-line shell)                                                                      |
| `src/pages/fr/projets/[slug].astro` | French route; English documents fill in where there's no French one                               |
| `src/components/CaseStudy.astro`    | The page: renders markdown, composes the React components                                         |
| `src/components/TheNavbar.astro`    | The floating pill; on case studies it carries `ReadingCompanion` (progress ring and section menu) |
| `src/components/ChatPanel.tsx`      | The persistent chat                                                                               |
| `src/lib/use-chat.ts`               | The conversation's state: asking, stopping, retrying, saving                                      |
| `src/lib/references.ts`             | Turns the assistant's `work:` and `page:` links into addresses                                    |
| `scripts/functions-server.mts`      | Runs the Netlify functions for `pnpm dev` and the tests                                           |
| `evals/`                            | Real questions for the assistant, and a short prompt for small models                             |
| `src/lib/rehype-case-study.ts`      | Heading anchors, and image captions and lightboxes                                                |
| `src/lib/lightbox.ts`               | Zooming and panning in the lightboxes                                                             |
| `src/lib/i18n.ts`                   | Typed `t()` over the string tables in `src/i18n/`                                                 |

## Not built yet

Image resizing (images are served at full size).
