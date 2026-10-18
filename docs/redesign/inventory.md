# Content inventory

What exists today, and where it lives, as of 2026-10-18. This is the input to workstream 1 (information architecture and content). Facts first, then what they imply for the redesign.

## Where content lives

| Content                   | Location                                                                                                      | Notes                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Case studies (6 EN, 6 FR) | Content repo: `content/{en,fr}/work/*.md`                                                                     | Pulled at build by `@nuxt/content`'s git source                                                 |
| Case study media          | This repo: `public/images/<slug>/`                                                                            | The content repo's README calls this "for now"                                                  |
| Tool icons                | This repo: `public/images/tools/`                                                                             | Referenced by path from frontmatter                                                             |
| Résumé data               | **Two copies:** content repo `resume/work-experience.mts`, and this repo `app/assets/data/work-experience.ts` | They differ. The content repo's copy feeds the assistant; this repo's copy feeds the About page |
| Résumé PDFs               | This repo: `public/docs/` (EN and FR)                                                                         | A third, hand-maintained copy of the résumé                                                     |
| UI strings                | This repo: `i18n/locales/{en,fr}/index.ts`                                                                    | The French table is cast to the English type, so French-only keys are invisible to TypeScript   |
| Assistant prompt          | Content repo: `prompts/system-prompt.md` (template) → `scripts/build-prompt.mts` → `dist/system-prompt.md`    | Fetched at Netlify build by `scripts/fetch-prompts.js`                                          |
| Navigation                | This repo: `app/assets/data/navbar-links.ts`                                                                  | About, Work, Contact                                                                            |

A push to the content repo's `main` triggers a Netlify build through a build hook (`.github/workflows/deploy-acollier.yml`).

The local clone at `~/projects/acollier-content` is on `resume-content-update`, one commit ahead of `main` ("Updates resume data with current role and revised French copy"). That commit isn't in production yet.

## Case studies

| EN slug                     | FR slug                            | Order | Featured | EN words | Media (img/video) | Format |
| --------------------------- | ---------------------------------- | ----- | -------- | -------- | ----------------- | ------ |
| `agentic-analysis-report`   | `rapport-analyse-agentique`        | 0     | yes      | 1,642    | 4 / 2             | New    |
| `focus-recommendations`     | `focus-recommendations`            | 1     | yes      | 1,100    | 6 / 0             | New    |
| `customizable-dashboard`    | `tableau-de-bord-personnalisable`  | 2     | yes      | 1,272    | 6 / 1             | New    |
| `schedio`                   | `schedio`                          | 4     | no       | 477      | 5 / 0             | Old    |
| `environmental-testing-app` | `application-test-environnemental` | 5     | no       | 698      | 5 / 2             | Old    |
| `dna-test-ui`               | `interface-test-adn`               | 7     | no       | 732      | 12 / 1            | Old    |

- **Two formats.** The three newer, featured studies follow TL;DR → Context → What I did → Outcome, at 1,100–1,650 words. The three older ones are a shorter challenge → process → outcome narrative and lean on screenshots.
- **Every study is translated.** `CLAUDE.md`'s "French translations are incomplete" is out of date.
- **There's no link between translations.** Four of six French files use different slugs, and nothing in the frontmatter says which English study they translate. The language switch goes from `/work/dna-test-ui/` to `/fr/projets/dna-test-ui/`, which serves the English fallback, while the French text sits at `/fr/projets/interface-test-adn/`. Combined with the Schedio bug (D-007), most French case studies can only be reached from the French work index.
- **Frontmatter:** `title`, `description`, `featureImage`, `tags`, `tools`, plus optional `order`, `featured`, `links`. No role, timeframe, company or client, outcomes or metrics, or translation key. `order` has gaps (3 and 6 are unused).
- **Raw HTML in markdown:** images as `<img>` tags in some places, videos always as `<video>` tags with inline styles.

## Assistant prompt

- **The template** has role, tone, behaviour, "How Alex Works" and personal sections, plus two placeholders: `{{PORTFOLIO_CONTENT}}` and `{{RESUME_CONTENT}}`.
- **The build** concatenates every English case study _verbatim_, frontmatter, image tags and all, and appends the English résumé rendered to markdown. The result is about 700 lines.
- **French is excluded** (commit "Removes french content from build"). The prompt tells the model to answer in the visitor's language anyway.
- **There are no URLs or section IDs in the prompt,** so the assistant can't link to anything reliably today. This is the input for Q-008 (typed references) and the catalog question in workstream 1.

## Pages today

| Page       | Content                                                                                     | Data                                               |
| ---------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Home       | Already chat-centred: greeting, chat, and featured work cards shown until the first message | `featured: true` studies                           |
| Work index | All studies, ordered                                                                        | Collection query                                   |
| Case study | Markdown, TOC, tools, links, reading progress                                               | Collection entry                                   |
| About      | Prose blurb, experience, education, skills, résumé download                                 | `app/assets/data/work-experience.ts`, i18n strings |
| Contact    | Form → `functions/mail.mts`                                                                 | n/a                                                |

The assistant is also a resizable sidebar on every page, through the default layout.

## What this implies for the redesign

1. **Résumé data needs one source.** It exists in three places that already disagree. The content repo is the natural home: it already feeds the assistant, and the About page and PDFs could be generated from it.
2. **Translations need an explicit key.** Either shared slugs across locales, or a `translationOf` field. Without one, the locale switcher and the assistant can't map between languages.
3. **Structured frontmatter would serve three consumers at once:** cards (role, timeframe, outcome line), the assistant (grounding and typed references), and the case study header (summary block). Candidates: `summary`, `role`, `client`, `period`, `outcomes`, `translationKey`.
4. **The prompt should carry a catalog, not raw files.** Typed references need valid IDs (slug and section per locale), not verbatim markdown with image tags. This is also where `get_case_study` would eventually take over.
5. **The old and new formats need a decision:** bring the older studies up to the new structure, keep them as a lighter "archive" tier, or retire some.
6. **Media could move to the content repo** so a case study is self-contained. That's optional, and cuts across the image-resizing work in workstream 6.
