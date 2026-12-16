# Design

Read this before any UI work on the site. It holds the rules and the reasons behind them.

- **Values** live in `src/styles/tokens.css` and `theme.css`. This file names tokens and doesn't repeat their values, except where the number is the point.
- **How to write the CSS** (layers, CUBE, naming, ordering) is in `.claude/rules/css.md`.
- **The history** is in [`redesign/DECISIONS.md`](./redesign/DECISIONS.md). What's left to build is in [`redesign/PLAN.md`](./redesign/PLAN.md).

When a rule here changes, edit it here and log the decision there.

## What it should feel like

Precise, calm and direct, in the neighbourhood of Linear but with more room. A visitor should come away knowing what Alex does and having seen real work, or having asked about it. The site is itself a sample of the work, so care in the details matters more than anything that announces itself.

## Principles

1. **Structure before colour.** Hierarchy comes from size, weight, grey and space. If a page needs colour to make sense, fix the structure. Colour comes from the work shown on a page, not from the site around it.
2. **One thing to notice.** Each page has one element that leads: the composer on home, the first project on Work, the text on a case study. Everything else is quieter.
3. **Subtract before rearranging.** When a page feels busy or unclear, take something out before moving things around.
4. **Moderate steps.** Emphasis comes from being one step stronger than the surroundings, not three. A 60rem composer with a near-black border and 24px text was too much; 48rem with body-size text on a grey fill was enough.
5. **Left-aligned.** Text starts at a left edge everywhere, including home. Blocks can be centred on the page; the text inside them isn't. A centred home was tried and rejected.
6. **The work leads.** Client work comes before side projects, and the page stays quiet around it.

### What to avoid

- **The generic AI-product look:** cards with a coloured left border, small labels above headings, excessive all caps, gradients, stacks of identical rounded cards with icons.
- **Anything that resembles Claude's or Anthropic's own UI.** A tinted, rounded ask panel with hairline-separated prompts and a black Send button was rejected for this.
- **Documentation-site utilitarianism,** which is what the Vue site drifted into.
- **Harsh black on white,** and large areas of white with nothing to organise them.

## What's settled

| Area                                       | Status                                                                                                                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type, colour, spacing                      | Settled for now ([D-020](./redesign/DECISIONS.md#d-020), [D-021](./redesign/DECISIONS.md#d-021))                                                                                         |
| Shape and elevation                        | Settled                                                                                                                                                                                  |
| Page frame, case study column, Work, About | Settled                                                                                                                                                                                  |
| Home                                       | Settled for now                                                                                                                                                                          |
| Navbar                                     | Settled: a pill at the top right, holding the chat and settings ([D-022](./redesign/DECISIONS.md#d-022), [D-026](./redesign/DECISIONS.md#d-026), [D-027](./redesign/DECISIONS.md#d-027)) |
| Section navigation on long reads           | Open: progress ring or tick marks (Q-011)                                                                                                                                                |
| Chat panel                                 | A floating panel ([D-027](./redesign/DECISIONS.md#d-027)); its messages are settled for now                                                                                              |

Treat settled areas as rules. In the others, follow the principles and expect change; don't copy their details elsewhere.

## Foundations

### Type

- **One typeface, Public Sans.** It's plain by design, so character comes from proportion, headings and the work. `--font-heading` stays a separate token so headings can diverge later.
- **Monospace is for code only.** Never for labels, dates or metadata.
- **Body text is slightly lighter than regular** (`--font-weight-regular`), because Public Sans draws dark at reading sizes. Headings are semibold; buttons and quiet titles are medium.
- **Headings tighten as they grow.** Use `--tracking-heading` by default and `--tracking-display` for display sizes. Never add positive tracking.
- **Page titles are lowercase and end with a full stop,** like the favicon's "a." So are the section headings on Work and About, the chat panel's heading, and home's intro and the line above its projects. Case study titles and company names keep their own capitals. Write it that way in the strings, not with `text-transform` ([D-046](./redesign/DECISIONS.md#d-046)).
- **Display sizes are fluid** (`--text-3xl` and up), so don't add breakpoints to resize headings.

| Role                                     | Size          | Colour                         |
| ---------------------------------------- | ------------- | ------------------------------ |
| Short page title (Work, About)           | `--text-5xl`  | `--color-text-strong`          |
| Sentence-length title (home, case study) | `--text-4xl`  | `--color-text-strong`          |
| Section heading in a case study          | `--text-3xl`  | `--color-text-strong`          |
| Section heading elsewhere                | `--text-2xl`  | `--color-text-strong`          |
| Introduction under a title               | `--text-xl`   | Muted; `--color-text` on About |
| Long-form text                           | `--text-lg`   | `--color-text`                 |
| Interface text                           | `--text-base` | `--color-text`                 |
| Metadata, labels, secondary actions      | `--text-sm`   | `--color-text-muted`           |

Balance headings that can wrap (`text-wrap: balance`) and use `text-wrap: pretty` on paragraphs. Set numbers that change in place, such as a section counter, in tabular figures.

### Colour

- **Neutral greys, no accent.** Red is for errors only. An accent may return later by pointing the link or primary tokens at a new ramp, so never hardcode the assumption that there isn't one.
- **The primary action is the strongest contrast on the page:** near-black in light, near-white in dark. Use at most one per view.
- **Body text is softer than full contrast,** which is tiring over long paragraphs. Headings take `--color-text-strong`.
- **Links in running text are always underlined.** They share the text's colour, so the underline is the only thing marking them. It rests muted and takes the text's colour on hover. Links whose position already marks them (navigation, project titles) have no underline at rest.
- **What floats is lighter than the page,** in both themes: `--color-surface-raised`, edged with `--color-border-raised`. It's only for the navbar, menus and the chat panel. A black shadow barely shows in dark, so the fill has to do the lifting. Hover on it is `--color-surface-raised-hover`.
- **Surfaces in the page show depth, not importance.** Use the roles (`--color-surface-sunken`, `--color-surface-hover`), never the numbered steps. There are three steps because a fourth would drop muted text below 4.5:1.
- **Both themes are equal.** Declare a colour once with `light-dark()` and check it in both. The lightbox is the one surface that's always dark.

### Space

- **Use the spacing scale.** Nothing between its steps.
- **Space does the grouping.** A heading has several times more space above it than below, so it belongs to what follows. Reach for space first, then a hairline, then a change of surface.
- **Hairlines separate items in a list or mark the end of a region.** Don't box things that space already groups.

### Shape

Corners depend on what the thing is, not on how big it is:

| Shape        | Token           | Use for                                                                                                   |
| ------------ | --------------- | --------------------------------------------------------------------------------------------------------- |
| Fully round  | `--radius-full` | Buttons, icon buttons, the navbar and the links in it                                                     |
| Large (16px) | `--radius-lg`   | Surfaces that hold controls: the composer, form fields, menus, the chat; and the visitor's messages in it |
| Medium (6px) | `--radius-md`   | Images, video, menu items                                                                                 |
| Square       | none            | Page regions, such as the contact block                                                                   |

An outer shape is always rounder than what sits inside it.

### Elevation

**Only things that float over the page cast a shadow:** the navbar, menus and the chat panel. They use `--shadow-float` with the raised fill and border. Everything in the page is flat and is set apart by space, a hairline or its fill. Images count as part of the page; where a pale screenshot would dissolve into the background, give it a hairline border.

### Motion

- **Motion explains a change:** where something came from or went. It never decorates.
- **What comes and goes in the navbar makes its own room.** The chat button and section menu grow in and shrink away between pages, and the pill resizes with them.
- **It's quick and never blocks input.** Colour changes use `--duration-fast`; small movements use `--duration-fast` or `--duration-base`. Only the lightbox, which changes the whole screen, uses `--duration-slowest`.
- **Movements are small.** A menu fades in over 4px. The chat panel fades in over 8px from under the navbar as it's opened, and the page moves over with it; it doesn't animate between pages. The chat rises 24px as it covers home, and drops the same way when it leaves. The first time a visitor closes the chat on home, the project cards move from the fan to their places, one just after another, and the line above them fades in; on phones, which have no fan, the cards rise the same 24px. Nothing animates on scroll, and nothing slides across the page except the chat, between home and its panel on the right.
- **Reduced motion is handled once, in the reset.** Don't add another media query for it.

### Icons

Lucide, outline only, in the colour of the text beside them. Use an icon alone only when its meaning is widely understood, and always give it an accessible name. Don't use icons as decoration beside headings or list items. The arrows on home's starter questions are the exception: they mark plain text as something to press.

## Layout

- **Every page sits in one centred frame,** `--page-wide` (60rem). It fits beside the open chat at 1440px.
- **Running text keeps to `--page-measure`** (40rem, about 75 characters). Never let a paragraph fill the frame.
- **Wider things are centred on the text column.** Media on a case study extends evenly past the text on either side. Left-aligned text in a wide, empty column looked lopsided. Home is the exception: the intro starts at the composer's left edge, and the work is centred under it.
- **A label beside its text uses `.split`:** heading on the left, text on the measure at right, stacked when there isn't room. About and Work's archive use it.
- **Page content responds to its container, not the window,** because opening the chat narrows the page. Use viewport queries only for the shell: the navbar, the chat and the page padding.

## Pages

### Home

Three things in order: who Alex is, ask something, see the work.

- The composer is the element to notice. It's the only thing that fills the full 48rem, and it has a fill of its own: white in light, a step up from the page in dark. The product pieces only take their own colours when pointed at.
- Starter questions are plain muted text, each led by a small right arrow, not chips or cards. Each has a specific answer in the content: a decision, a change of mind, a trade-off. They live in `src/lib/questions.ts`, written normally and lowercased in CSS, so the message one sends keeps its capitals.
- Featured projects are a small fan of three cards, tucked into the foot of the window on wide screens. Pointing near the fan lifts it, and pointing at a card raises and straightens that one. Phones have no fan before a conversation: the navbar's Work link leads to the same projects.
- Each card holds a **piece of the product** (`WorkPiece`): one real part of the interface, redrawn at a readable size in the product's own colours ([D-025](./redesign/DECISIONS.md#d-025)). It's drawn in the site's greys until its card is pointed at, so that it doesn't compete with the composer.
- A piece keeps the product's real content and layout, with the surrounding app left out. Don't shrink a screenshot, and don't abstract it into a generic chart. Its colours stay in `WorkPiece.css`.

**A conversation slides over home on its own surface** ([D-030](./redesign/DECISIONS.md#d-030)): the chat panel, as wide as home and centred, holding only the messages and the composer. On wide screens it's docked to the foot of the window, with only its top corners rounded ([D-041](./redesign/DECISIONS.md#d-041)). Starter questions and featured projects stay behind on home. "New conversation", an icon button under the composer, clears it and slides it away. A round close button floating beside its top right corner (wide screens only), or the navbar's chat button, closes it and keeps it ([D-040](./redesign/DECISIONS.md#d-040)): home comes back with the featured projects in the composer's place, laid out flat instead of fanned under a short line that introduces them (stacked on phones, with their pieces in colour, since there's no pointer to bring it out), and no composer or starter questions until there's a new conversation ([D-039](./redesign/DECISIONS.md#d-039)). Going to another page slides the conversation right, into the panel.

### Work

- The first project leads with an image across the frame; the rest pair up below. The archive is a list of one-line rows ([D-014](./redesign/DECISIONS.md#d-014)).
- Cards show the one-line `description`. The full `summary` opens the case study.
- The whole card is clickable, through a single link on its title.

### Case study

- One reading column, with media out to the frame. No sidebar. The header is wider than the text (`--page-header`, 48rem), and both are centred.
- Images have a caption under them, at the text's left edge. A round icon button in the corner marks them as something to enlarge; pressing anywhere on the image does it. The lightbox fits the image to the window, with only a close button above it. Pressing the image zooms in on that point, and dragging or scrolling moves around ([D-042](./redesign/DECISIONS.md#d-042)).
- The header is the title, the summary, then the facts as label and value rows, with hairlines between them and none above or below. The facts aren't cards or tags.
- The text ends with a link to the contact form. Below a hairline come the project's links and the neighbouring projects. There's no button for the chat: the navbar has one, and a second at the foot wasn't useful.

### About

- Introduction, experience and education, ending in the contact form on a sunken block that runs to the edges and foot of the page.
- The contact form has no page or navbar link of its own. "get in touch" leads to it from the end of each case study and the top of About ([D-045](./redesign/DECISIONS.md#d-045)).
- The form is name, email and message, all required, with lowercase labels and button. No new fields ([D-019](./redesign/DECISIONS.md#d-019)).

## Components

- **Buttons.** Primary is a round, filled button with a verb for a label. Everything less important is a link or plain text; there's no outlined secondary button. Hover changes the fill by one step.
- **Project rows and cards** are one component, `WorkEntry`, with a variant for each density. Add a variant before adding a component.
- **Composer.** The same component on home and in the chat. It has a visible border at rest, which darkens a little on focus (lightens in dark), to just over the 3:1 it needs. The send button is a right arrow, like the starter questions', on a grey fill that steps up once there's something to send. While a reply arrives, send becomes stop. Its placeholder is lowercase, and becomes "reply" once there's a conversation.
- **Messages.** The visitor's sit on the right, filled, with the large radius. The assistant's are plain text on the surface, with no bubble; headings in them become bold text. While one is on its way it says "Thinking…". One that stops early says why, in muted text, with "Try again" beside it. "New conversation" is an icon button under the composer, on home and in the panel alike, beside a line saying that conversations are logged. On home that line comes last, under the starter questions, never inside the composer.
- **Open by default.** Beside the page on wide screens, until the visitor closes it; that choice is remembered across visits ([D-038](./redesign/DECISIONS.md#d-038)). On phones it covers the page, so it starts closed. It doesn't take focus unless the visitor opens it.
- **Empty chat.** A heading and three questions, just above the composer, and nothing else ([D-034](./redesign/DECISIONS.md#d-034)). On a case study they're about that project; elsewhere, about the work.
- **Navbar.** One opaque pill, fixed to the top of the window, above where the chat opens. It's centred on the chat; when it's wider than the chat, their right edges line up instead. It sits in the same place whether the chat is open or closed. Pointing at something gives one signal: a light dot under a link, a background behind a button. Its text is weighted so that its stems match the icons' strokes, and is lowercase, with no full stop. The current section's title is lowercased in CSS, because it comes from the content; the menu it opens shows titles as written. The settings menu is lowercase too. It holds the section menu on case studies, then home, Work, About, chat and settings. Home only has the chat button once there's a conversation, because until then its composer is the way in. The section menu comes first so that its changing title never moves the links. The current page, and the chat button while the chat is open, are marked by a small, muted dot under them and stronger text. The settings button only gets the stronger text. Keep it short: something new goes in the settings menu or on a page before it goes in the pill.
- **Menus** open from their button, next to it. They use Base UI for behaviour and our CSS for looks ([D-018](./redesign/DECISIONS.md#d-018)). Settings is the smallest: a labelled segmented control for language (EN, FR) and one for theme (sun, moon), with the option in effect raised. Pressing anywhere on one switches it, and the raised thumb slides across.
- **Form fields** have a visible label above them; a placeholder isn't a label. They look like the composer: the same corners, a fill lighter than what's behind them, and a border that carries focus. On a sunken block in dark, the fill and border go a step lighter so the field doesn't disappear.

## The assistant

- **It's offered, never imposed.** It doesn't open by itself, interrupt, or take the visitor somewhere they didn't ask to go ([D-008](./redesign/DECISIONS.md#d-008)). Scrolling up stops it following the reply, and a small round button leads back to the end.
- **Nothing is reachable only through it.** Every page reads completely without the chat or JavaScript.
- **It belongs to the site.** It uses the same type, greys and shapes as everything else, with no sparkles, gradients or mascot.
- **Away from home, it opens from the navbar:** a floating panel with the pill's fill, edge and shadow. It sits under the pill. On wide screens the page moves left to make room and still runs behind it; on phones it covers the page.

## Accessibility

- Text has at least 4.5:1 contrast on every surface it can sit on. Control edges and focus indicators that carry meaning have at least 3:1.
- One global focus ring. The exception is a control whose own edge carries focus, such as the composer and form fields, and that edge must reach 3:1.
- State never depends on colour alone. Pair it with a fill, weight, icon or text.
- Use the native element or attribute first (`aria-current`, `aria-expanded`, `disabled`), and style from it.
- French runs longer than English. Check both before fixing any width.

## Known gaps

Where the site doesn't follow this document yet. Remove each line as it's fixed.

- [ ] Work thumbnails use `--shadow-float` and lift on hover (`WorkEntry.css`), and case study media has a drop shadow (`prose.css`). Both should be flat.
- [ ] The section menu on case studies uses the medium radius (`ReadingCompanion.css`); menus use the large one.
- [ ] `base.css` sets `label` in monospace.
- [ ] `typography.css`, most of `forms.css`, and the button and arrow links in `elements.css` are unused leftovers from the old site, some with shapes that contradict this document.

## Review checklist

Before calling a page done, check that:

- [ ] One element leads, and you can say which
- [ ] There's at most one primary button in view
- [ ] Nothing could be removed without losing something
- [ ] Every value comes from a token
- [ ] Only floating things have shadows
- [ ] It holds up in light and dark, on a phone, and with the chat open
- [ ] It works in French
- [ ] It works with a keyboard, and reads completely without JavaScript
