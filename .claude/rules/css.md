# CSS authoring conventions

Styles are plain CSS. There is no preprocessor and no PostCSS plugin —
what you write is what ships.

The organising idea is CUBE CSS: **C**omposition, **U**tility, **B**lock,
**E**xception, over a shared set of design tokens.

## Cascade layers

Every rule in the project lives in a layer. The order is declared once, in
`src/styles/layers.css`, which holds that one statement and nothing
else:

```css
@layer reset, tokens, theme, global, composition, utility, block, exception;
```

**That statement has to be the first one the browser parses.** Layer order
is fixed by first mention, and the bundler decides which stylesheet
arrives first. If a component's does, `block` and `exception` are
registered ahead of everything, and no later statement can move them: the
cascade quietly inverts. So the statement reaches the browser two ways:

- `Base.astro` inlines `layers.css` into the head, ahead of every
  stylesheet. This is the one that binds.
- `reset.css` `@import`s it, in case the inlined copy ever goes missing.

Never write the order out a third time: add a layer by editing
`layers.css`.

| Layer         | Holds                                                                            |
| ------------- | -------------------------------------------------------------------------------- |
| `reset`       | `sanitize.css` and its `reduce-motion.css` partial, imported with `layer(reset)` |
| `tokens`      | `tokens.css` — the ramps and every dimensional scale                             |
| `theme`       | `theme.css` — the `--color-*` palette and the light/dark switch                  |
| `global`      | `base.css` — bare element styling                                                |
| `composition` | `compositions.css` — layout primitives                                           |
| `utility`     | `utilities.css` — single-job, token-derived classes                              |
| `block`       | components: each component's stylesheet, and `prose.css`                         |
| `exception`   | state and variant rules, keyed off `data-*` attributes                           |

A later layer beats an earlier one **regardless of specificity**, so
nothing in this project needs `!important` or a selector-weight trick to
win. The order is CUBE's own acronym: compositions arrange, utilities
carry the default for a recurring decision, blocks specialise it, and
exceptions override everything.

Note the direction that implies — **a block beats a utility**, not the
other way round. That is what lets a block take `.list-bare` for the reset and still set
its own margins.

A few consequences to remember:

- **Unlayered CSS beats every layer.** Anything you add must be inside a
  layer or it silently wins over the whole system.
- **`@import` cannot appear inside `@layer { … }`.** Import into a layer
  instead — `@import url('x.css') layer(reset)` — or keep the `@import` at
  the top of the file, above the layer block, when the imported file wraps
  itself.
- **A block outranks `global`, so a block must defer on purpose.**
  `prose.css` keeps its heading rules from overriding `base.css`'s
  `h*:first-child { margin-top: 0 }`, for example.
- **`prefers-reduced-motion` is handled once, globally, in `reset`.**
  `reduce-motion.css` already covers it for every animation and transition
  in the project — don't add a second `@media (prefers-reduced-motion:
reduce)` block anywhere else.

## File conventions

- Global stylesheets live in `src/styles/*.css`, each wrapping its
  whole contents in the single `@layer` it belongs to, and each imported in
  `Base.astro`. The import order is documentation; the cascade order comes
  from the layer statement.
- A component's styles are in a `.css` file beside it with the same name,
  which the component imports. Rules go in `@layer block { … }`, followed by
  `@layer exception { … }` if it has states or variants.

## Design tokens

All colours, spacing, radius, and type values come from custom
properties declared in `tokens.css` and `theme.css` — those two files are
the only place tokens are declared, split as described below. Never
hardcode these values; breakpoints in query conditions are the one
exception, for the reason below.

That list is wider than colour and spacing: `tokens.css` also carries the
duration/easing pair, font-weight, elevation (`--shadow-sm` /
`--shadow-md`), a z-index scale (`--z-raised` … `--z-nav`, in steps of
10), status colour (`--color-surface-error` / `--color-text-error`), and the
themed focus colour. A bare literal in any of those categories —
`250ms`, `font-weight: 700`, `z-index: 12` — is a defect now, the same
way a hardcoded hex value already was.

Only the two `cubic-bezier()` curves in use are tokenised, as
`--ease-standard` and `--ease-emphasized`; bare `ease` and `ease-out`
keywords stay keywords. A one-off rhythm that isn't a step on a scale can
stay literal, with a comment saying so.

Both themes are declared once, via `light-dark()` resolving against
`color-scheme`. To add a token that differs between themes, add a single
`light-dark(<light>, <dark>)` declaration; do not add a
`prefers-color-scheme` block.

`theme.css` holds every value that depends on which theme is in effect:
the whole `--color-*` namespace, plus the `color-scheme` switch and the
`[data-theme]` overrides the settings menu stamps. It is a layer of its own,
after `tokens`, so a theme that restates a palette token outranks the
default by layer as well as by selector weight.

**The split is by kind, not by subject.** `tokens.css` holds constants —
`--space-4: 1rem` means the same thing in either theme. A palette token
is not a constant: it is a function of runtime state, and inert without
the `color-scheme` in `theme.css`. That dependency is what separates the
two files, and the existing naming already draws the line — every
semantic token is `--color-*` and no ramp step is.

The ramps stay in `tokens.css`, because a ramp step _is_ a constant;
`theme.css` reaches across for them, which is what `light-dark()` needs.
Two tokens straddle the line and the namespace decides: `--shadow-sm` /
`--shadow-md` and `--focus-ring-width` / `--focus-ring-offset` are
dimensions, so they stay in `tokens.css` and reference `--color-shadow`
and `--color-focus` from `theme.css`.

Do not split a token family across the two files. The surface _roles_
(`--color-surface-sunken`) carry no `light-dark()` of their own, but they
are the vocabulary over the scale and travel with it — as do the
theme-invariant members of the palette like `--color-text-on-primary` and
`--color-scrim`.

A blocking inline script in `Base.astro` reads any theme saved to
`localStorage` and stamps `data-theme` on `:root` before first paint, so a
visitor with a saved choice never sees a flash of the OS theme. It runs
again after each client-side navigation, which replaces the root element's
attributes.

A ramp step (`--grey-700`) is not a value to style with — reach for the
semantic palette (`--color-text-muted`). Naming a themed colour a
component owns is the one place a ramp is fair game outside `tokens.css`,
because that is what `light-dark()` needs:

```css
.chat-form {
  --submit-bg: light-dark(var(--grey-200), var(--grey-800));
}
```

That form is also the answer whenever a component's value differs between
themes. Never hand-roll the switch with a `[data-theme]` rule plus a
`prefers-color-scheme` block — it takes six lines to say what
`light-dark()` says in one, and it is easy to write the pair so that
pinning a theme stops working. If what varies is not a colour, express it
as one: an opacity applied to a colour is a colour.

A ramp keeps every step even where nothing currently consumes it. A ramp
is a designed palette, not dead code — an unused step is the next value
you reach for, not weight to trim.

## Surfaces

Surfaces are a **scale** that defines values and a **role vocabulary** that
names them, both in `theme.css`. Components use the roles
(`--color-surface-sunken`, `--color-surface-hover`) and never the numbered
steps.

It is a **depth** scale: each step moves _away from the page_, which is
darker in light and lighter in dark. **Three steps is the ceiling.** A
fourth would drop the weakest text under 4.5:1.

- Adding a **step** is expensive: it needs a contrast check against its
  neighbours, every text token and its border.
- Adding a **role** is one line reusing a checked value. Delete a role
  nothing uses.

What floats over the page (the navbar, menus and the chat) is outside the
scale, because it gets lighter in both themes: `--color-surface-raised`.

### Borders pair with their surface

A border is matched to the surface it sits on **by measured contrast
ratio, not by ramp step count**.

| Surface                  | Border                  |
| ------------------------ | ----------------------- |
| `--color-surface`, `-1`  | `--color-border`        |
| `--color-surface-2`      | `--color-border-strong` |
| `--color-surface-input`  | `--color-border-input`  |
| `--color-surface-raised` | `--color-border-raised` |

`--color-border-subtle` is below hairline contrast on purpose, for quiet
rules inside a region.

### Text is named by emphasis, not by surface

`--color-text`, `--color-text-strong`, `--color-text-muted` and
`--color-text-error` clear 4.5:1 on every neutral surface in both themes.
That is a checked invariant, and it is why there is no `on-surface` family
to keep in sync. Only _filled_ surfaces carry an `on-*` pair:
`--color-text-on-primary`.

### Do not re-declare a value under a second name

When two roles legitimately share a value, alias one to the other
(`--color-surface-input: var(--color-surface-sunken)`) so the sameness is
enforced and a future divergence is a one-line edit.

## Focus

One global rule, in the `global` layer of `base.css`, draws the focus
ring for the whole site:

```css
:focus-visible {
  outline: var(--focus-ring-width) solid var(--color-focus);
  outline-offset: var(--focus-ring-offset);
}
```

Components should not hand-roll their own. The one carve-out is text
fields, whose border carries focus instead, shifting to
`--color-border-input-focus`. The composer deletes its textarea's outline
and shifts the border of its wrapper, with
`:has(.composer__input:focus-visible)`; contact fields shift their own. Don't stack an outline on top of
that.

## Custom property shadowing

A custom property resolves by ordinary CSS inheritance, not by cascade
layer — a property declared on a component's root class always beats one
inherited from `:root`, whatever layer either rule sits in. Layer order
only decides between rules that target the _same_ property on the _same_
element; it has no say once a nearer ancestor already supplies a value.

So a component-local custom property must never share a name with a token:
it would shadow the token for the component's whole subtree, and no layer
could win it back. Alias the token or use another name.

## Compositions

`compositions.css` holds layout primitives: `.wrapper`, `.stack`,
`.cluster` and `.with-sidebar`. A composition arranges whatever is placed
inside it and decides nothing else — no colour, no type, no border, no
knowledge of what it contains.

Each is tuned through the custom properties named in its comment, set by
the block that uses it or inline:

```html
<ul
  class="cluster"
  style="--cluster-space: var(--space-2)"
></ul>
```

Prefer a composition to re-declaring `display: flex` inside a block. Add
a new primitive only when it has at least two unrelated call sites; if a
rule would only ever apply to one component, it belongs in that
component's `<style>` block.

Knobs are custom properties, so they **inherit**. A nested composition of
the same kind picks up the outer one's value unless it sets its own.

## Utilities

`utilities.css` holds single-job classes whose value comes from a token:
`.visually-hidden`, `.list-bare`, `.font-mono`, `.text-muted`.

A utility names a decision that recurs across components with nothing
else in common. It is not a shorthand for an arbitrary declaration, and
not a way to assemble a component out of class names in the template — if
you find yourself reaching for four of them on one element, that element
wants a block.

Because a block outranks a utility, a utility carries the default and the
component departs from it in its own stylesheet. That also means a
utility cannot rescue you from a block that sets the same property: fix
the block instead.

Only reach for a utility where a template can actually carry the class.
Styling that lands on rendered markdown (`prose.css`), on a bare
element (`label`, `code`, `kbd`), or on a pseudo-element stays a
declaration.

## Blocks and BEM

Blocks use BEM. The block is the component or layout class; elements are
`__element`, modifiers are `--modifier`. Native nesting cannot concatenate
a selector, so write element and modifier selectors out in full, at the
top level:

```css
@layer block {
  .post-item { … }
  .post-item__heading { … }
  .post-item__link { … }

  .post-item--featured .post-item__heading { … }
}
```

A block should hold only what is genuinely idiosyncratic to it. Layout
relationships go to a composition; repeated single-property values go to
a utility.

## Exceptions

An exception is a block in a state (`data-open`, `data-active`) or in a
variant (`data-variant="quick"`, `data-role="user"`). Both live in the
`exception` layer, which is last, so they beat the block without needing
to out-specify it:

```css
@layer block {
  .work-entry__title {
    font-size: var(--text-2xl);
  }
}

@layer exception {
  .work-entry[data-variant='quick'] .work-entry__title {
    font-size: var(--text-sm);
  }
}
```

State and variant are **attributes, not classes** — a `--modifier` class
would sit in the block layer alongside the thing it is meant to override,
and would have to win on selector weight. The attribute keeps the block's
class list stable, and it reads as what it is: markup describing state.

**Reach for a native attribute first.** Most interactive state already has
one, it is required for assistive tech regardless, and styling off it
means there is a single source of truth rather than a `data-*` shadowing
an ARIA state that has to be kept in sync:

| State                     | Attribute       | Selector                    |
| ------------------------- | --------------- | --------------------------- |
| a disclosure is open      | `aria-expanded` | `[aria-expanded='true']`    |
| a toggle button is on     | `aria-pressed`  | `[aria-pressed='true']`     |
| the current item in a set | `aria-current`  | `[aria-current='location']` |
| a control is unavailable  | `disabled`      | `:disabled`                 |

Only where nothing native fits — a purely presentational state like
`data-collapsed` or `data-resizing` — reach for `data-*`.

**Match the value, never the presence.** Write `data-open={isOpen}` and
select `[data-open='true']`. React renders `false` as `data-open="false"`,
which is present, so testing for presence gives a state that is always on.

Base UI is the exception: it marks its own states by presence
(`[data-popup-open]`, `[data-starting-style]`), so those are selected that
way. Keep them in the `exception` layer with a comment.

A structural distinction that is not state, such as two placements of the
same component, stays a modifier class.

## Nesting

Native CSS nesting is used for anything that does not need
concatenation — pseudo-classes, pseudo-elements, compound selectors,
descendants, and at-rules:

```css
.post-item__link {
  color: var(--color-link);

  &:hover { … }
  &::after { … }

  @media (width > 768px) { … }
}
```

Maximum **3 levels** of nesting, not counting the `@layer` wrapper.
Pseudo-classes and pseudo-elements count as a level.

Note that `&` in native nesting behaves like `:is()` over the parent
selector list, so with a mixed-specificity parent list the nested rule
takes the specificity of the _most_ specific parent. Split the rule up
if that matters.

## Breakpoints

Media and container query conditions cannot read `var()` — custom
properties resolve per element, and a query has no element to resolve
against. So query conditions hardcode their value:

```css
@media screen and (width > 768px) { … }
@container (width >= 480px) { … }
```

The canonical set is documented alongside the `--bp-*` custom properties
in `tokens.css`: sm 480, md 768, lg 960, xl 1200, xxl 1440. Use `--bp-*`
in declarations (`max-width: var(--bp-xl)`); use the literal in queries,
and keep the two in sync by hand.

Use range syntax (`width > 768px`), not `min-width` / `max-width`.

Prefer an intrinsic composition to a query where one exists —
`.with-sidebar` reflows on its own and needs no container query.

## Ordering

The `stylelint-order` plugin enforces alphabetical property order and,
within each block, custom properties → declarations → nested rules →
`@media` → `@container`. This now applies inside `@layer` blocks too, so
a plain rule may not follow an at-rule in the same layer.
