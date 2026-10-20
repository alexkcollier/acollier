# Information architecture and navigation: proposal

**Status: draft for review.** Builds on [D-004](./DECISIONS.md#d-004) (agent first, browsing first class), [D-008](./DECISIONS.md#d-008) (conservative navigation), [D-011](./DECISIONS.md#d-011) (`translationKey`) and [D-014](./DECISIONS.md#d-014) (archive tier). Open questions are marked **Q:** and collected at the end.

## Principles

1. **The conversation is the spine.** One persistent conversation runs through the whole visit. It changes shape between pages but never resets.
2. **Every page stands on its own.** A visitor who never opens the chat can reach and read everything. Nothing is reachable only through the agent.
3. **Agent and browsing lead to the same places.** The agent links to the same URLs the navigation does, so a reply's link and a menu click land on the same page.
4. **Each mode hands off to the other.** Pages offer ways into the conversation ("Ask about this project"), and replies offer ways out to pages (typed references, Q-008).

## Page set

| Page       | EN              | FR                    | Purpose                                                                      |
| ---------- | --------------- | --------------------- | ---------------------------------------------------------------------------- |
| Home       | `/`             | `/fr/`                | The conversation, front and centre, with a way to browse                     |
| Work index | `/work/`        | `/fr/projets/`        | Everything, scannable: featured as rich cards, the archive as a compact list |
| Case study | `/work/<slug>/` | `/fr/projets/<slug>/` | The full story, with a header built from frontmatter                         |
| About      | `/about/`       | `/fr/a-propos/`       | Background, experience, skills, résumé, and contact (**Q1**)                 |
| 404        |                 |                       | A way back, plus the chat                                                    |

URLs stay as they are today, so cutover needs no redirects (except `/contact/` if **Q1** merges it). The locale switcher maps between languages through `translationKey`.

Not in v1: a colophon (Q-002) and live demos (Q-003).

### Home

- **Above the fold:** one positioning line, the chat input, and a few starter prompts drawn from the content ("What kind of work does Alex do?", "Show me the AI work", one per featured study).
- **Below it, for browsers:** the featured studies as cards, and a link to the work index.
- **After the first message,** the conversation takes over the page and the browsing content steps aside (**Q2**).

### Work index

- **Featured tier:** rich cards from frontmatter: title, `summary`, `role`, `company`, `period`, first `outcome`.
- **Archive tier:** a compact list (title, one line, period), visibly secondary.
- Filtering by tag is out of v1.

### Case study

- **Header from frontmatter:** title, `summary`, then a facts row (`role` · `company` · `period`) and `outcomes`. The body keeps its own Context prose ([`frontmatter-schema.md`](./frontmatter-schema.md)).
- **Body, then a closing "Ask about this project"** entry point that opens the chat with this study as context.
- **Archive studies** use the same template; the header does the work their body lacks.

## The conversation across pages

One conversation, two shapes, which answers Q-004:

| Where                            | Shape                                                                     |
| -------------------------------- | ------------------------------------------------------------------------- |
| Home                             | **Centre stage.** The conversation is the page.                           |
| Every other page, wide screens   | **Docked** in a column beside the content, collapsible to a slim bar.     |
| Every other page, narrow screens | **A compact input bar** at the bottom that expands into a sheet (**Q3**). |

Following a link from a reply on the home page moves the conversation from centre stage to the dock. With view transitions, it can visibly travel there, which makes "the conversation follows you" literal. Going back home brings it back to centre stage.

Starter prompts adapt to the page through the page context the spike already passes: on a case study, "What was Alex's role here?" or "What came out of this?".

## Navigation

- **Global navigation stays minimal:** name (to home), Work, About, the locale switch and the theme switch. The chat isn't a navigation item, because it's always present. Contact lives in About and in calls to action (**Q1**).
- **Within a case study,** the table of contents is the main wayfinding. Reading progress could fold into it, showing how far through each section you are, instead of a separate bar under the navbar (**Q4**).
- **Layout pressure on wide screens:** content, table of contents and chat dock make three columns. Below about 1200 px, the table of contents would move into the case study header or collapse. This is the main layout problem for the design foundations work.

## Open questions

- **Q1: Merge About and Contact?** Proposed: one `/about/` page ending in the contact form, with `/contact/` redirecting to `/about/#contact`. The alternative is to keep Contact as its own page.
- **Q2: What does home become after the first message?** Proposed: it becomes the conversation view, still at `/`, with the featured work reachable but out of the way. The alternative is to keep the home layout with the conversation growing inside it.
- **Q3: How does the chat work on phones?** Proposed: a compact input bar that expands into a sheet over the page. The alternative is a separate full-screen conversation view.
- **Q4: Where does reading progress go?** Proposed: fold it into the table of contents. The alternatives are to redesign the bar or drop it.
