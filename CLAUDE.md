# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev             # dev server at localhost:4321, including the Netlify functions
pnpm build           # static build in dist/
pnpm check           # type check the site and the functions
pnpm test            # browser tests against the build (run pnpm build first)
pnpm lint            # ESLint
pnpm lint:css        # Stylelint
pnpm format          # Prettier (it has no parser for .astro files)
```

`pnpm eval` asks the assistant real questions. On Gemini it costs money and adds to the logs.

## Before you start

- **UI work:** read `docs/DESIGN.md` (visual rules, what's settled, known gaps).
- **Anything larger:** read `docs/redesign/PLAN.md` (what's left, open questions) and `docs/redesign/DECISIONS.md` (numbered decision log). Tick off progress as work lands, and log new decisions rather than editing old ones.

## Architecture

A personal portfolio site (acollier.ca): **Astro** with **React** islands, built to static files and deployed to Netlify, with Netlify Functions for the chat and the contact form.

| Path               | Holds                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `src/`             | The site. `docs/site.md` maps its files.                                                                               |
| `tests/`, `evals/` | Browser tests, and real questions for the assistant.                                                                   |
| `functions/`       | Netlify functions.                                                                                                     |
| `public/`          | Static files.                                                                                                          |
| `prompts/`         | The assistant's prompts, built by the content repo. Not in git; may be a link to a sibling checkout.                   |
| `scripts/`         | `fetch-content.js` (below), `functions-server.mts` (the functions, for `pnpm dev` and the tests) and `encode-webm.sh`. |

### Content

Case studies are Markdown in a separate private repo. `src/content.config.ts` defines two collections, `work_en` and `work_fr`, with one schema. It reads `CONTENT_DIR`, else a sibling checkout (`../acollier-content`), else the clone `scripts/fetch-content.js` makes in `.data/content-repo`, and fails the build if there is none. A translation is matched to its original by `translationKey`; French falls back to the English document where there is none.

### Deploys

Merging to `main` deploys to production, and pull requests get previews. The build (`netlify.toml`) runs `scripts/fetch-content.js`, which clones the content repo and builds the prompts, then builds the site. It needs `CONTENT_REPO_URL`, `CONTENT_REPO_USER` and `CONTENT_REPO_TOKEN`.

### Languages

English has no prefix (`/work/`) and French is under `/fr/` with its own segments (`/fr/projets/`). Each route is a small file in `src/pages/` around a shared component. Strings are in `src/i18n/`, read with the typed `t()` in `src/lib/i18n.ts`. Starter questions for the chat are in `src/lib/questions.ts`.

### The assistant

`ChatPanel.tsx` is one React island in the base layout, kept across client-side navigation with `transition:persist`. It posts to `/api/chat` (`functions/chat.mts`), which calls Gemini, or Ollama or canned replies locally. Netlify limits it to 10 messages a minute per IP address. Replies are Markdown that links with typed references (`work:schedio#outcome`), which `src/lib/references.ts` resolves.

The client router runs bundled scripts once, so per-page setup listens for `astro:page-load`.

### Contact form

`ContactForm.tsx` posts to `/.netlify/functions/mail`, which sends through Mailgun (`MG_API_KEY`, `MG_DOMAIN`, `MG_RECIPIENT`). Both functions report errors to Sentry (`SENTRY_DSN`).

### Styling

Plain CSS with custom properties, organised as CUBE CSS in cascade layers. See `.claude/rules/css.md`. Values are in `src/styles/tokens.css` and `theme.css`.

### Static files

`public/images/` holds case study media, in folders named after the content's slugs. Make videos with `scripts/encode-webm.sh` (needs `ffmpeg`). `public/docs/` holds the résumé PDFs.

Google's analytics tag is only added when Netlify builds for production (`CONTEXT`).
