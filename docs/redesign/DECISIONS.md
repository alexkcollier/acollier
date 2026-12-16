# Decision log

Decisions for the redesign and migration, newest last. Each entry is numbered and dated and says what was decided, why, and what it rules out. Don't edit a past decision: add a new entry that supersedes it, and mark the old one **Superseded by D-xxx**.

## D-001

**2026-10-17: Move from Nuxt/Vue to React.**

Reasons: job-market alignment, the React ecosystem, and ergonomics. Nuxt's auto-imports and the mixed-file tooling (Volar) make LSP and editor support unreliable, especially in Neovim. The framework (Astro or React Router v7) is still open; see Q-001 in the plan.

Ruled out: Next.js, as too much overhead for a statically generated site.

## D-002

**2026-10-17: Stay statically generated on Netlify.**

Pages are prerendered HTML. Dynamic behaviour goes through Netlify Functions (chat, mail).

## D-003

**2026-10-17: Redesign alongside the migration, built fresh, and cut over all at once.**

Porting the Vue components and then redesigning them would mean writing every component twice. The new presentation is built from scratch. What doesn't depend on the design carries over: the content repo and schema, the i18n tables, the Netlify Functions, `public/`, and the CSS architecture. The switch happens in one go, because serving one static site from two frameworks page by page isn't worth the routing work.

The design is done in code, iterating in the browser, with no mockups.

## D-004

**2026-10-17: The agent is the primary experience, with browsing fully supported.**

Home centres on the chat, and the assistant is integral to every page. Every case study remains a linkable, statically generated page that works without the chat. The content repo may change to support this, for example with structured fields that ground the agent and drive cards.

## D-005

**2026-10-17: Keep the CSS architecture.**

CUBE CSS, cascade layers declared once in `layers.css`, and tokens split between `tokens.css` and `theme.css`, as described in `.claude/rules/css.md`. Token values are expected to change.

## D-006

**2026-10-17: TypeScript 6 until Volar-based tools support TypeScript 7.**

TypeScript 7 doesn't yet expose the API that Volar-based editor and type-check tools need; Microsoft expects it in 7.1. Revisit once that ships and Volar adopts it.

## D-007

**2026-10-17: Don't fix the Nuxt site's French Schedio bug before cutover (resolves Q-005).**

`/fr/projets/schedio/` (and any French document sharing its slug with an English one) serves the English text on the current site. The new site already serves the French document, so the fix arrives with the cutover. Fixing the Nuxt app first would be throwaway work.

## D-008

**2026-10-18: The agent navigates conservatively, and never over the visitor.**

- By default, the agent offers navigation as a link in its reply.
- It navigates on its own only when the visitor explicitly asks to go somewhere ("take me to…", "open…").
- If the visitor navigates during a turn, any navigation the agent attempts later in that turn is suppressed and offered as a link instead.

Why: unrequested navigation is disorienting and takes control away from the visitor. The framework spike's mock agent navigated eagerly; that was a test convenience, not the intended behaviour.

## D-009

**2026-10-18: Stay on Astro (resolves Q-001).**

The framework spike passed every criterion in Astro: a reply survives navigation mid-stream and through back/forward, the agent can navigate and point at a section, page and agent share context, and pages render without JavaScript. The friction was small and known: per-page scripts must listen for `astro:page-load`, and shared state between islands is hand-rolled. Astro keeps content collections and static-first pages, which React Router v7 would have meant rebuilding.

Revisit if the agent needs to render components into page content (for example, inline cards inside a case study). That is where a single React tree would clearly win. The React components, rehype plugin, i18n and CSS would all carry over.

## D-010

**2026-10-18: Agent actions start as links, not tool calls.**

The current chat has no tool calls; replies are plain text. Under D-008, navigation is offered as markdown links in the reply. The client router turns clicks on them into client-side navigations, so the conversation survives, and hash links (`/work/schedio/#outcome`) point at sections, with `:target` styling for the highlight. Structured actions (tool calls, an event-stream reply format, returning action results to the model) are deferred until something needs them, such as explicit "take me there" navigation.

## D-011

**2026-10-18: Link translations with a `translationKey` frontmatter field.**

Each case study gets a `translationKey` shared by its English and French versions. French slugs stay French (`/fr/projets/interface-test-adn/`). The locale switcher and the assistant map between languages through the key, and English fallback applies only when no document in the locale has that key.

Ruled out: shared slugs across locales, which would be simpler but leave French URLs in English.

## D-012

**2026-10-18: The résumé copies stay separate for now.**

This repo's `app/assets/data/work-experience.ts` is a prose version for the About page; the content repo's `resume/work-experience.mts` is résumé-focused and feeds the assistant. The PDFs in `public/docs/` should match the content repo's copy, but drift is tolerable for the time being. Revisit if keeping them in step becomes a burden.

## D-013

**2026-10-18: Add structured frontmatter to case studies.**

Candidate fields: `summary`, `role`, `client`, `period`, `outcomes`, plus `translationKey` (D-011). They serve cards, the case study header and the assistant (grounding and typed references) from one source. The exact schema is defined in workstream 1.

## D-014

**2026-10-18: The older case studies become an archive tier.**

Schedio, the environmental testing app and the DNA test UI stay as they are: shorter narratives without the TL;DR → Context → What I did → Outcome skeleton the newer studies share. They aren't rewritten. The work index presents them more lightly, and their structured frontmatter (D-013) supplies the summary and outcome the body lacks. The tier is marked in frontmatter; the exact field is part of the schema work.

Ruled out: rewriting them to the new skeleton (high cost for older work) and retiring them (Schedio still supports the design-systems story).

## D-015

**2026-10-18: Links between case studies are typed references, resolved through `translationKey`.**

Case study bodies link to each other with `work:<translationKey>` (optionally `#section`) instead of hard-coded paths like `/work/focus-recommendations`. The renderer resolves them to the right URL for the page's locale (D-011), falling back to the English document where no translation exists, and flags references that don't resolve at build time. Hard-coded paths break in French and whenever a slug changes.

This is the same reference syntax proposed for assistant replies (Q-008); adopting it for content doesn't decide that question.

## D-016

**2026-10-19: Adopt the information architecture proposal.**

As set out in [`information-architecture.md`](./information-architecture.md): five pages (home, work index, case study, about, 404) at today's URLs, and one persistent conversation that is centre stage on home and docked everywhere else. Its open questions resolved as:

- **About and Contact merge** into `/about/`, which ends in the contact form. `/contact/` redirects to `/about/#contact` (and the French equivalent to `/fr/a-propos/#contact`).
- **After the first message, home becomes the conversation view,** still at `/`, with featured work reachable but out of the way.
- **On phones, the chat is a compact input bar** that expands into a sheet over the page.
- **Reading progress stays a bar, redesigned,** rather than folding into the table of contents.

## D-017

**2026-10-19: The navbar becomes a floating pill.**

A compact, floating navigation bar replaces today's full-width navbar. It carries the global navigation from D-016: name (to home), Work, About, and the locale and theme switches. It persists across client-side navigation. Its exact placement, its behaviour on phones (where D-016 puts the chat input bar at the bottom), and its relationship to the redesigned reading progress bar are design work in workstreams 2 and 3.

## D-018

**2026-10-19: Use Base UI for interactive primitives, styled with our own CSS.**

Interactive components (menus, popovers, dialogs, toggles and the like) come from Base UI (`@base-ui/react`), which is headless and ships no CSS. Our styles apply through `className` and its state attributes, inside the usual cascade layers. Since Base UI adds no unlayered CSS, it doesn't disturb the layer order.

**Carve-out from the CSS conventions:** Base UI marks state with attributes that are present or absent (`[data-open]`, `[data-checked]`), not `'true'`/`'false'` values. Style those with presence selectors, following the library's contract. The "bind the value, never the presence" rule in `.claude/rules/css.md` still applies to attributes we set ourselves; it exists because Vue renders `false` as a present attribute, which doesn't happen with attributes Base UI removes.

Base UI components are React, so in Astro they run inside islands, and any part of them that needs JavaScript also needs a no-JS fallback where it carries navigation or content (D-004).

## D-019

**2026-10-20: Two fixed requirements for the content pages.**

- **Home keeps prominent quick links to the featured case studies,** visible without interacting with the chat and without scrolling far, on every screen size. They are tested and key for conversion, so they stay even after home becomes the conversation view (D-016).
- **The contact form stays exactly as it is: name, email and message, all required.** No new fields.

## D-020

**2026-12-15: One typeface, Public Sans, for now (resolves Q-010).**

Body and headings share Public Sans, and monospace is kept for code. The aim was a sans that isn't humanist and reads as direct. Hanken Grotesk was too humanist. Schibsted Grotesk, Figtree and Archivo were each tried on the Agentic Analysis Report page before settling here. Inter was ruled out for being everywhere. Public Sans is plain by design, so personality has to come from the headings, colour and the work itself. `--font-heading` stays as its own token, so headings can still diverge.

## D-021

**2026-12-15: Neutral greys, with no accent colour for now.**

The warm stone ramp and the green and amber ramps are replaced by one truly neutral grey ramp; red stays for errors. Body text is deliberately softer than full contrast (10.6:1 in light, 12.8:1 in dark), and headings take the stronger `--color-text-strong`. The primary action is the strongest contrast on the page, near-black in light and near-white in dark, so `--color-text-on-primary` inverts with the theme. Links are text-coloured and always underlined, since colour no longer marks them. An accent can return later as a ramp that the link or primary tokens point at. The lightbox is always dark, so it sets `color-scheme: dark` and uses the normal text colour.

## D-022

**2026-12-15: The navbar pill sits at the bottom and holds the chat and settings (amends D-016 and D-017).**

The pill floats at the bottom of the window on every page. From left to right: a home icon (replacing the name), Work, About, the reading companion on case studies, a divider, then a chat button and a settings button. The current page's link has a filled background, and so does the button of whatever is open. Settings is a menu holding language and theme, with a `<noscript>` link to the other language, since the menu needs JavaScript.

The chat button is the only chat control outside the page itself. It opens the dock on wide screens and a panel above the pill on phones, replacing the resting composer in the corner and the phone input bar from D-016. On phones, going to another page closes the panel, because it covers the page.

## D-023

**2026-12-15: Case studies drop the "Built with" section (resolves Q-009).**

The grid of tool logos became a plain line of names, and then went. A bare list doesn't say why a tool was chosen or what was done with it; that belongs in the text. Some case studies don't name their stack there yet: Focus Recommendations names none of its tools, the DNA test UI doesn't mention Adobe XD, and the Customizable Dashboard leaves out React and TypeScript. The `tools` frontmatter stays while the Nuxt site is in production, since it still requires and shows it; it can be removed from the content at cutover.

## D-024

**2026-12-15: Design rules live in `docs/DESIGN.md`, including shape and elevation.**

The plan's design principles move there and are rewritten to match where the design has landed. The old ones called for warm paper-and-ink neutrals with one natural accent, which D-021 had already replaced. Values stay in the token files, and reasons stay in this log.

Two rules are new. **Shape** follows what a thing is: buttons and the navbar are fully round, surfaces that hold controls take 16px, and media and fields take 6px. **Shadows** are only for things that float over the page, so images in the page are flat. The prototype's departures from these are listed in the document under "Known gaps".

## D-025

**2026-12-15: Home shows redrawn pieces of the featured products.**

Home had nothing to look at: a headline, an empty composer and small grey text. It now shows one piece of a featured product beside the project rows, redrawn as SVG in the product's own colours: the Focus Recommendations chart at rest, and the Agentic Analysis Report's chat or the dashboard's editor when that project is pointed at or focused. The site around it stays neutral (D-021). The intro now starts at the left edge of the 48rem composer, and the work is narrower and centred at the foot of the page, instead of a 40rem column under a wider composer.

Tried and rejected: cropped screenshots in three equal cards, which were crowded and unreadable, and grey abstract drawings, which could have been anyone's product. The dark theme's colours are our interpretation, since the product screenshots are light only. The labels stay in English on the French page, as they do in the screenshots.

Also mocked up, and left for the real chat: opening a starter question's answer on home itself, with the project's piece inside it (D-016).

## D-026

**2026-12-15: The navbar pill floats at the top right (amends D-022).**

It moves from the bottom of the window to the top right of the content column, on every page and screen size. What it holds is unchanged. Its menus open downwards, and on phones the chat panel opens below it. This frees the foot of home for the work.

## D-027

**2026-12-15: The chat is a floating panel, and reading progress leads the navbar pill (amends D-022 and D-026).**

On wide screens the chat was a square dock in its own tone. It's now a raised panel with the pill's fill, edge and shadow, sitting under the pill. The pill is centred above it, unless the pill is wider, as on case studies; then their right edges line up. The pill is fixed to the window instead of riding the content column, and keeps its place when the chat is closed, so the button doesn't move when it's pressed. The page moves left to make room, but still runs behind the panel, so full-width blocks and the scrollbar reach the window's edge. Phones keep the panel over the page, with the same look.

The reading companion moves from after the links to the far left of the pill. On wide screens a case study's pill is anchored on the right, so a changing section title grows it leftwards and the links stay still. Pages also start lower, to give the pill more room.

## D-028

**2026-12-15: What floats over the page is lighter than the page.**

The navbar, menus and chat had the page's own fill, so only a shadow and a hairline separated them, and in dark the shadow barely shows. They now take `--color-surface-raised`: white in light, `#212121` in dark. It sits outside the depth scale, which gets darker in light. Dark couldn't reuse the next grey, because that's the sunken fill. Muted text clears 4.5:1 on the raised fill and on its hover and current fills. The composer is a sunken field everywhere, as it already was on home.

## D-029

**2026-12-15: On home, a conversation is the whole page (refines D-016 and D-022).**

Home has no chat button, because its composer is the chat. The first message replaces the page with the conversation, with the composer moving to the foot. Going to another page moves the conversation into the floating panel, already open, and the chat button appears in the navbar. On phones, where the panel would cover the page the visitor just asked for, it starts closed behind the button. Returning home makes the conversation the page again.

The featured projects stay as links under the composer (D-019). "New conversation" clears the messages and brings home back. Every page but home shows the chat button even before there's a conversation, since it's the only way to start one there.

## D-030

**2026-12-15: Home's conversation is a surface that slides over the page (amends D-019 and D-029).**

The conversation was a flat page of its own, and getting there was too big a movement: the composer travelled down the window while the page faded around it. It's now the same raised surface as the panel, as wide as home and centred over it. It rises a short way as it fades in. Going to another page slides it to the right, where it becomes the panel; coming home slides it back.

Starter questions and featured projects aren't repeated once a conversation is under way. This narrows D-019: the quick links stay prominent on home itself, but not beside a conversation. "New conversation" is a small button under the composer, and now appears in the panel too. On home it slides the surface away; in the panel it clears the messages and leaves the panel open.

The visitor's messages take the raised hover fill and the large radius, like the rest of what floats, and the composer's placeholder becomes "Reply".

## D-031

**2026-12-15: Replies link with typed references, which the site resolves (resolves Q-008, supersedes D-010).**

Replies are Markdown. The assistant links with `work:<translationKey>`, optionally with `#section`, or `page:<name>`, and never writes a URL. The browser turns a reference into the address in the visitor's language, so a conversation's links follow a change of language. Anything the site doesn't know, including every ordinary URL, shows as plain text. An unknown section links to its page. Sections are named by their English heading ids; a translation's sections are matched by position.

Putting `open:` in front (`open:work:schedio`) takes the visitor there, for when they ask to go. It happens at most once a reply, and not if they've gone somewhere else since asking (D-008); then it's only a link. Whether they asked is left to the model, and checked by `pnpm eval`.

Replies are built as React elements from parsed Markdown, never as HTML, so nothing in one can inject markup.

The references are taught by a second prompt, `agent-prompt.md`, built in the content repo from the same template. The site in production keeps `system-prompt.md`, because it can't resolve references. The chat function picks the prompt by whether the request describes a page (`context`), which only the redesign does.

Confirmed on Gemini 3.5 Flash-Lite, the model in production, in both languages: `pnpm eval` passes all 14 questions with the full prompt. A 1.5B local model often leaves links out, so it only suits checking that things work.

## D-032

**2026-12-15: Gemini keeps the conversation, and the browser keeps a copy (resolves Q-007).**

Alex wants logs, and production runs on Gemini. Storing interactions (`store: true`) puts every conversation in AI Studio's logs, so the next message continues the stored one by ID. Logs need a project on the paid tier, which keeps them for up to 55 days.

The browser keeps the transcript for the tab and sends all of it each time. When Gemini no longer knows the ID, the function starts a new interaction from the transcript, and the visitor notices nothing. A reply that was stopped or failed drops the ID, because what Gemini stored may not match what the visitor saw.

The endpoint is public, so a question is capped at 2,000 characters and a conversation at 60 messages.

## D-033

**2026-12-15: The prototype runs the real chat function, locally and in tests.**

`astro dev` starts `astro/scripts/functions-server.mts`, which runs the functions in `functions/` without the Netlify CLI. The browser tests use the same server over the built site, with canned replies (`LOCAL_LLM_PROVIDER=mock`), so they cover the function as well. Real answers are checked separately with `pnpm eval`, because they vary and can cost money.

## D-034

**2026-12-15: An empty chat is about the page, and says that conversations are logged (resolves Q-012).**

The empty panel was a blank surface over a composer. It now has a heading and three questions just above the composer: about the project on a case study, and about the work elsewhere.

Tried and rejected: a muted picture of the project above them, which was distracting, and a list of the featured projects. The questions are enough.

The starter questions were generic ("What kind of work does Alex do?"). Each one now has a specific answer in the content, and asks for what a page doesn't say at a glance.

A line under the composer says that conversations are logged and tells visitors to leave out personal or confidential details. It's always there, not only before the first message. "New conversation" becomes an icon button beside it.

## D-035

**2026-12-15: Smaller signals in the navbar, a wider case study header, and no cross-fade on home.**

- **Navbar:** a muted dot under the item replaces the filled background for the current page and the open chat (amends D-022). The settings button has none.
- **Settings:** a sliders icon, and two small labelled segmented controls instead of lists. Each has two options, so pressing anywhere on one switches it. It's a popover now, not a menu, because it holds links and toggles side by side.
- **Case study header:** 48rem, over text that stays at 40rem. Both are centred, so their left edges differ. The facts have hairlines between them, and none above or below. The featured projects on home now do the same.
- **Case study footer:** "Ask about this project" is gone. The navbar's chat button already offers questions about the project.
- **Home's pieces:** they swapped with a blended cross-fade, which some graphics cards drew as torn fragments of all three. Now only the one being shown is painted, and the swap is instant (amends D-025). At rest the piece is drawn in greys; in full colour it competed with the composer.

## D-036

**2026-12-15: The chat has a rate limit and its own address, and analytics returns.**

The chat function now lives at `/api/chat`, because Netlify only limits functions with a path of their own. It allows 10 messages a minute per IP address, and the chat asks visitors past that to wait. The Nuxt site calls the new address too.

Google's tag is the same one as production's. It's added when Netlify builds for production (`CONTEXT`), so previews and tests aren't counted. It relies on the tag's own tracking of history changes to count moves between pages, as the Nuxt site did.

## D-037

**2026-12-15: The Astro site replaces the Nuxt app in one step.**

The branch removes the Nuxt app instead of keeping both. They couldn't be separated halfway: the Astro site imported the strings and résumé data from the Nuxt app's folders, and building those on a clean checkout needed Nuxt's generated TypeScript config. Both now live in `src/`.

The site moves from `astro/` to the repo root, where Astro expects it, with one `package.json` and lockfile. Netlify clones the content repo before building (`scripts/fetch-content.js`), and the build fails if there's no content, because Astro would otherwise publish a site with no case studies.

Merging to `main` is the cutover. To go back, republish an earlier deploy in Netlify, or revert the merge. Old addresses such as `/contact/` don't redirect, by choice.

## D-038

**2026-12-15: The chat starts open beside the page.**

On wide screens the panel is open on every page except home until the visitor closes it, and it stays closed from then on (`localStorage`). It was closed until asked for, which hid the assistant behind an icon. On phones it covers the page, so it still starts closed there.

A script in the page's head decides this before the first paint, so the page doesn't shift as the chat loads. Opening and closing it has a short animation; moving between pages doesn't replay it.

## D-039

**2026-12-15: A conversation on home can be closed without losing it (amends D-029, D-030 and D-038).**

The sheet covered home with no way back except "New conversation", which threw the conversation away. The navbar's chat button now appears on home once there's a conversation, and opens and closes the sheet. Closing it uncovers home.

With the conversation closed, the featured projects take the composer's place, laid out flat instead of fanned, on phones too. A short line introduces them, and the first time after each page load the cards move up from the fan into place as the line fades in. The composer and starter questions are for starting, so they're hidden until "New conversation" brings them back. Two other versions were tried first: the composer saying "Reply", which asked for a reply to something out of sight, and a preview of the conversation in its place. The navbar's button is the only way back to the conversation.

Open or closed is now one state on every page, home included, and on wide screens it's remembered as before. Closed on home, the panel stays closed elsewhere; closed elsewhere, coming home shows the page and not the conversation. On phones going anywhere closes it, so home always arrives uncovered.

## D-040

**2026-12-15: The sheet on home has its own close button (amends D-039).**

A round icon button floats beside the sheet, level with its top. A header across the sheet was tried first, but it held nothing else. The button does what the navbar's chat button does: closes the sheet and keeps the conversation. Focus goes to the navbar's button, which is still the only way back.

Only the sheet on wide screens has it. On phones the sheet fills the page right under the navbar's button, and elsewhere the panel does the same, so that button is enough.

## D-041

**2026-12-15: The sheet on home is docked to the foot of the window (amends D-030).**

Floating clear of every edge, the sheet was a big blob: the navbar pill's fill, border, shadow and round corners on a box nearly as tall as the window, and mostly empty in a short conversation. On wide screens it now runs off the foot of the window, with no border there and only its top corners rounded. Its width and the way it comes and goes are the same.

A flat version was mocked up beside it, with no surface at all and the conversation straight on the page in a 40rem column. Docked was the clear choice.

Phones keep the floating sheet, and so does the panel on other pages.

## D-042

**2026-12-15: Lightboxes fill the window, then zoom, without a library.**

The lightbox never enlarged an image past its own size, so "Click to zoom" often did little: several images didn't grow at all. An image now opens as large as the window allows. Pressing it zooms in on that point, to its full size or twice the fitted size, whichever is larger, and pressing again zooms out. Panning is the browser's own scrolling, plus dragging with a mouse. A close button replaces the line of instructions, and pressing beside the image still closes it.

Captions are visible on the page. The lightbox had them too at first, but they only repeated the page, so there they just name the dialog for screen readers. They come from the alt text in the content, which was already written that way; the title, which says what the image is, becomes the alt text.

PhotoSwipe and yet-another-react-lightbox were considered. Both are built for galleries and bring their own CSS and 12 to 17 KB of script, and the native dialog needed little more to do the same job. There are no previous and next buttons, because the images make sense beside their text.

## D-043

**2026-12-15: The favicon is "a." on a rounded tile.**

The old one was a headshot, which couldn't be made out at 16px. The new one is a lowercase a and a full stop, in Public Sans Bold and the site's greys. The letter is outlined, because a favicon can't load a font, and the full stop is round. It's an SVG that inverts with the system's dark mode, with an `.ico` for browsers that don't take one and a PNG for phones' home screens.

An A on the fanned cards from home was built first, but the cards aren't a motif anywhere else. Also tried: a capital A, alone and over the navbar's dot; initials; the navbar pill; and a drawn face. An A beside a caret read as "AI", and an A made of two leaning cards looked like Anthropic's logo.

## D-044

**2026-12-16: The composer is lighter than the page, with a softer focus border (amends D-028).**

In light, the sunken grey fill under a dark focus border looked muddy. The fill is now white there; dark keeps its fill, which was already lighter than the page. The focus border drops to the middle grey in both themes, the quietest step that still clears 3:1. Contact fields share it, which fixes theirs being too faint, and take the composer's corners, lighter fill and border-only focus.

The send button always has a grey fill, one step stronger once there's something to send. Its icon is the starter questions' right arrow instead of a bent one. A black button stays ruled out.

## D-045

**2026-12-16: Contact stays on About, and other pages link to it.**

Only the assistant's replies linked to the contact form, so a visitor had to open About and scroll to its foot to find it. "Get in touch" now leads there from the end of each case study, above the footer's hairline, and from the top of About. A link in home's intro was tried and dropped.

A separate contact page was considered again (D-016 merged it into About). It would mainly earn a place in the navbar, which is already full on phones, and would hold only three fields.

## D-046

**2026-12-16: Page titles are lowercase and end with a full stop.**

Home now opens with "alex collier. / designer. builder." over a line on experience, also in lowercase, "ai" and "b2b" included. Work and About's titles follow, and so do their section headings. The line above home's projects is now just "here's some of my work.", with the link kept. The style picks up the favicon (D-043) and gives a plain typeface some character without adding anything to the page.

The navbar's text is lowercase too, without the full stop, because its links are labels, not titles. That includes the current section on case studies, and the settings menu. The chat panel's heading is a title, so it gets the full stop.

The contact form's labels and send button are lowercase, to match its heading, now just "get in touch." So are the links to it and to the résumé. The starter questions and the composer's placeholder are too, names included: under the chat's lowercase heading, the mix looked off. The questions are lowercased in CSS, so the message one sends keeps its capitals.

Everything else keeps its capitals: body text, messages in the chat and the "Try again" beside them, names that only show in tooltips or to screen readers, and browser tab titles. So does "Links" at the foot of a case study, to keep the flow of the page.

Case study titles, company names, LinkedIn and GitHub are proper names, so they keep their capitals. The French home title uses verbs, "je conçois. je construis.", because the nouns for "builder" are gendered.
