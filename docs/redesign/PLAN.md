# Redesign and migration plan

The living plan for redesigning acollier.ca and moving it off Nuxt. Check progress against it, and update it as work lands. Decisions and their reasons go in [`DECISIONS.md`](./DECISIONS.md), numbered and dated. This file links to them rather than repeating them.

**For agent sessions:** read this file and `DECISIONS.md` before starting redesign work. When you finish something, tick it here. When something gets decided, add an entry to `DECISIONS.md`. When a question comes up, add it under [Open questions](#open-questions).

## Goals

- **The site reflects UX and frontend work in 2026.** Design engineering, design systems, AI product experiences and agentic interfaces, shown through the site itself as much as described.
- **The agent is the primary way in.** Home centres on the chat, and the assistant is part of every page, not a sidebar bolted on ([D-004](./DECISIONS.md#d-004)).
- **Traditional browsing stays first class.** Every case study is a real, linkable, statically generated page that works without the chat or JavaScript.
- **Better tooling and code ergonomics:** React and TypeScript, explicit imports, editor tooling that works ([D-001](./DECISIONS.md#d-001)).

## Design principles

- **Clean and simple, not sterile.** Restraint with warmth: a considered type scale, real contrast, and a few deliberate moments of character rather than decoration everywhere.
- **None of the generic AI-product look.** No left-bordered accent cards, no eyebrow labels over headings, no excessive all caps, no gradient-everything, no stacks of identical rounded cards with icons.
- **Inspired by Scandinavian and Japanese minimalism.** Warm paper-and-ink neutrals, generous negative space, hairlines over shadows, one natural accent, and calm, precise type whose character comes from proportion and spacing.
- **Motion is intentional and quick.** It explains a change (where something came from or went), never decorates. It is short, never blocks input, and never makes the visitor wait. Reduced motion is respected globally (`reduce-motion.css`).

## Constraints

- Static generation on Netlify; Netlify Functions for chat and mail.
- Bilingual (EN default, FR under `/fr/`), with English fallback where French is missing.
- Content stays in the separate content repo, which may change shape as part of this work.
- Keep the CSS architecture: CUBE, cascade layers, tokens ([D-005](./DECISIONS.md#d-005)). Token values are open.
- TypeScript 6 until Volar-based tooling supports TS 7 ([D-006](./DECISIONS.md#d-006)).

## Current state

- `astro/` holds a prototype of the case study page: Astro 7 + React, sharing content, CSS, i18n strings and `public/` with the Nuxt app. See `astro/README.md`.
- The Nuxt app in `app/` is still production.

## Workstreams

### 0. Framework decision

- [x] Spike: persistent streaming chat in the Astro prototype. Pass criteria, each a test in `astro/tests/spike.spec.ts`:
  - [x] The conversation, including a response mid-stream, survives navigation, including back/forward.
  - [x] The agent can trigger navigation and scroll to a section.
  - [x] The page knows what the agent is showing, and the agent knows what page and section the visitor is on.
  - [x] Static pages still render fully without JavaScript.
- [x] Decide Astro vs React Router v7 (prerendered): Astro ([D-009](./DECISIONS.md#d-009)).

**Spike results (2026-10-18).** All criteria pass, using a mock agent (`astro/src/lib/mock-agent.ts`) rather than the real chat function.

- **How it works:** Astro's `ClientRouter` plus `transition:persist` on one React chat island in the base layout. A small module store (`astro/src/lib/agent-store.ts`) carries page context and agent focus between the chat and the page.
- **Friction found:**
  - Bundled scripts run once under the client router, so per-page setup must listen for `astro:page-load` (the lightbox needed this).
  - Shared state between islands is hand-rolled; module singletons work because the router never reloads scripts.
  - Every page ships React (about 66 KB gzipped) once the chat is on it.

### 1. Information architecture and content

- [x] Inventory existing content: case studies, about, résumé, system prompt sources. See [`inventory.md`](./inventory.md).
- [x] Define the page set and navigation model, with chat at the centre: [`information-architecture.md`](./information-architecture.md), [D-016](./DECISIONS.md#d-016).
- [ ] Define what the agent can do beyond answering: navigate, cite and link sections, show case study cards, suggest follow-ups.
- [ ] Define the frontmatter schema (draft: [`frontmatter-schema.md`](./frontmatter-schema.md)) ([D-013](./DECISIONS.md#d-013)): `summary`, `role`, `company`, `period`, `outcomes`, `featureImageAlt`, `translationKey` ([D-011](./DECISIONS.md#d-011)), and a tier marker for the archive ([D-014](./DECISIONS.md#d-014)).
- [ ] Content repo: add the new frontmatter to all 12 case studies. Drafted in acollier-content#3; awaiting review of inferred values.
- [ ] Content repo: replace hard-coded links between case studies with `work:` references ([D-015](./DECISIONS.md#d-015)). Tracked in acollier-content#4; blocked until cutover, because the Nuxt site would render them as broken links.
- [ ] Renderer resolves `work:` references per locale and fails the build on unresolved ones.
- [ ] Locale switcher and fallback resolve through `translationKey`.
- [ ] Content repo: update the system prompt build to use the new structure.
- [ ] Re-evaluate how the agent learns the catalog (titles, URLs, section IDs per locale): system prompt or a tool. Section IDs are heading slugs, so renames and translations change them.
- [x] Fill French content gaps, or decide which pages stay English-only. No gaps: all six case studies are translated ([`inventory.md`](./inventory.md)).

### 2. Design foundations

- [ ] Type scale, colour, spacing, motion: revise token values. Type (2026-12-15): Public Sans for now ([D-020](./DECISIONS.md#d-020)), no positive tracking, fluid display sizes, tighter heading tracking, no monospace outside code. Case study text is 18px on a 40rem measure, with wide breaks between sections. Colour (2026-12-15): neutral greys, no accent for now ([D-021](./DECISIONS.md#d-021)). The prototype now owns its stylesheets in `astro/src/styles/`, forked from the Nuxt app's.
- [ ] Layout grid and the page shell with a persistent assistant surface. Layouts, third pass (2026-12-15): every page sits in one centred 60rem frame (`--page-wide`, set in `Base.css`). Case studies use a reading layout: one centred 40rem column (`--page-measure`, about 75 characters a line), with media out to the frame. Home varies its widths around the composer, the element to notice: it takes the page's full 48rem with body-size text on a sunken grey fill, as on the Vue site, and the other blocks are a left-aligned 40rem column centred on it, as case study text is on its media. A 60rem composer with a near-black border and larger text was too much. Above it, the tagline and one sentence; below it, starter questions as plain text, then the three featured projects as quiet 40rem rows (title, company and years), a smaller version of Work's archive list. On wide screens the page settles midway between the top of the window and the navbar, with equal space above and below the composer and its questions. A centred version closer to the Vue home was tried and rejected; left alignment is part of the design. Home and the chat panel share one `Composer`. The panel stays hidden on home until a conversation exists. Work has a full-width lead project over a pair. Cards show the one-line `description`, not the full `summary`. About, and Work's archive, use the `.split` composition: heading on the left, 40rem of text on the right. All reflow with container queries, so the chat dock counts. The closed chat bar rests at 13rem and widens in use; in windows between 960 and 1440px it overlaps the frame's right edge.
- [ ] Check both themes and phone width at each step.

### 3. App shell

- [x] Add Base UI (`@base-ui/react`) for interactive primitives ([D-018](./DECISIONS.md#d-018)). First use: the theme toggle.

- [ ] Navbar: a floating pill ([D-017](./DECISIONS.md#d-017)), persisted across navigation. Sticky at the bottom of the content column (moved from the top 2026-12-15), above the chat's input bar on phones and larger on desktop, and to the left between 960 and 1280px, where the closed composer would reach it. Opaque, with name, Work, About, language and theme. On case studies it carries the reading companion.
- [ ] Reading progress ([D-016](./DECISIONS.md#d-016)): a ring in the navbar pill with a section counter and the current section, opening a menu of sections (replaces the sidebar table of contents). Supersedes the hairline first pass.
- [ ] Assistant surface: centre stage on home, docked and collapsible elsewhere, a bottom input bar and sheet on phones ([D-016](./DECISIONS.md#d-016)). First pass (2026-12-15): on wide screens it rests as a small bar in the corner and opens into the dock when a message is sent, with a tone of its own.
- [ ] Theme switcher.
- [ ] Locale switcher.

### 4. Assistant

- [ ] Port the chat UI to React: streaming, markdown rendering, scroll button, errors.
- [ ] Persist conversation state across navigation and reloads.
- [ ] Page context to the agent (replaces today's `currentPath`).
- [ ] Reply format: markdown plus typed references the browser resolves (leading option, Q-008). This replaces the spike's mock actions and its highlight store.
- [ ] References render as client-side links, so the conversation survives navigation; section references highlight their target with `:target` ([D-008](./DECISIONS.md#d-008), [D-010](./DECISIONS.md#d-010)).
- [ ] Explicit "take me there" navigation as a reference type, honouring D-008 (suppressed if the visitor navigated during the turn).
- [ ] Later: a server-side `get_case_study(slug, section)` tool, so the agent reads content on demand instead of carrying it all in the system prompt. The tool loop stays on the server; the browser still receives text with references.
- [ ] Conversation persistence: `sessionStorage` per tab for now; revisit.
- [ ] Backend changes in `functions/chat.mts` as needed.
- [ ] Local LLM for development (issue #650).

### 5. Pages

- [ ] Home: conversation centre stage, becoming the conversation view after the first message ([D-016](./DECISIONS.md#d-016)). Prominent quick links to featured studies are required ([D-019](./DECISIONS.md#d-019)). First draft (2026-10-20): tagline, blurb, starter prompts that send into the chat, featured quick links; on phones the quick links come before the prompts. The centre-stage chat shape comes with the real chat.
- [ ] Work index, with the archive tier presented more lightly ([D-014](./DECISIONS.md#d-014)). First draft: featured and standard studies as image-led entries, the archive as a hairline-ruled list.
- [ ] Case study. First pass (2026-10-20): header from frontmatter (title, summary, role · company · period, outcomes); one reading column; no back link or sidebar; footer with "Ask about this project" (prefills the chat), links, tools and next/previous.
- [ ] About, ending in the contact form (→ `functions/mail.mts`) ([D-016](./DECISIONS.md#d-016)). First draft: blurb and links, experience, education, contact form. The form keeps exactly name, email and message, all required ([D-019](./DECISIONS.md#d-019)).
- [ ] 404.

### 6. Parity and cutover

- [ ] SEO: titles, descriptions, Open Graph, `hreflang`, sitemap.
- [ ] Redirects: `/contact/` → `/about/#contact`, and the French equivalent ([D-016](./DECISIONS.md#d-016)).
- [ ] French documents sharing a slug with English ones serve the French text (fixes the Nuxt bug left in place by [D-007](./DECISIONS.md#d-007)).
- [ ] Analytics (gtag, production only) and Sentry.
- [ ] Image resizing (replaces `@nuxt/image`).
- [ ] Content fetch at build time (replaces `@nuxt/content`'s git source and `scripts/fetch-prompts.js`).
- [ ] Netlify build command and publish dir.
- [ ] Remove the Nuxt app; update `CLAUDE.md`, `README.md` and `.claude/rules/`. The CSS rules gain the Base UI presence-attribute carve-out ([D-018](./DECISIONS.md#d-018)), and `vue.md` gives way to React and Astro conventions.

### Quality gates (every page, before cutover)

- [ ] Keyboard and screen reader pass, including the chat.
- [ ] JavaScript budget agreed and met.
- [ ] Both themes, phone width, reduced motion.

## Open questions

- **Q-002: Colophon page?** A "how this site is built" page. Not yet convinced.
- **Q-003: Live demos in case studies?** Probably only feasible for older work.
- **Q-006: How do action results reach the model?** Deferred: only relevant once structured actions exist ([D-010](./DECISIONS.md#d-010)). Proposed: the server tells the model a tool call was dispatched so the reply keeps streaming. The browser records what actually happened (navigated, offered as a link, suppressed, section not found) and sends it as tool results with the next message. The model must phrase actions as attempts, since it can't know the outcome within the turn.
- **Q-007: Who owns conversation history?** Deferred: there's no real persistence yet, so it doesn't bite. Today the browser sends the full message list, the Gemini path uses only the last message plus `previous_interaction_id` (history stored by Gemini, `store: true`), and the Ollama path uses the full list. Once the browser persists the transcript, a lost or expired interaction ID means a conversation the model no longer remembers. Options: the browser owns the history and sends it in full (the interaction ID becomes an optional optimisation), or Gemini owns it and the browser stores the ID and handles expiry. Also consider that `store: true` keeps conversations on Google's side.
- **Q-008: Reply format?** Leading option: markdown with a small vocabulary of typed references (for example `[the outcome](work:schedio#outcome)`), which the browser resolves against the catalog to locale-correct links, chips or cards. Unknown references degrade to plain text. Compared with plain links, it keeps URLs out of the model's hands, prevents broken links by construction, gives the UI something to render, and makes references checkable in evals. Compared with fully structured JSON, it streams naturally and is more reliable on small models. To be tested against real models (Gemini Flash-Lite and a local model, EN and FR) before it becomes a decision; if adopted, it supersedes D-010.
- **Q-009: What replaces the "Built with" tools section?** Today it's a grid of tool logos repeated per case study, with icons and URLs duplicated across files. To be rethought, not refactored.
- **Q-011: Tick-mark section nav for long reads?** Alex likes the pattern on Anthropic's news pages (seen 2026-12-15): a column of short horizontal ticks on the page's edge, apparently one per section. The current section's tick is longer and darker, and a dark pill beside a tick names its section. It shows progress and contents at once and takes almost no room. A candidate to replace the progress ring and section menu in the navbar pill ([D-016](./DECISIONS.md#d-016), [D-017](./DECISIONS.md#d-017)). To work out: names for keyboard and touch users, what phones get, and target size, since the ticks are thin and close together.
