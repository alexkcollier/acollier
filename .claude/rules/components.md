---
description: Astro and React component conventions for this project
paths:
  - '**/*.astro'
  - '**/*.tsx'
---

# Component conventions

- **Astro by default, React where there's interaction.** An `.astro` component ships no JavaScript. Reach for an island only for state or events, with the latest `client:*` directive that works.
- **Pages are thin.** A route file picks the locale and renders a shared component, so both languages stay the same.
- **Everything reads without JavaScript,** apart from the chat and the settings menu.
- **Imports are explicit.** Nothing is auto-imported.
- **Components are multi-word PascalCase,** with their stylesheet beside them under the same name, imported by the component.
- **Props are an `interface Props`.** Islands take their strings as props, because `t()` runs at build time.
- **Islands share state through `astro/src/lib/agent-store.ts`.** Module state survives client-side navigation.
- **Base UI supplies behaviour** for popovers and similar; our CSS supplies the looks.
- **Internal links end in a slash.** Take paths from `astro/src/lib/i18n.ts` rather than writing them out.
- **Per-page scripts listen for `astro:page-load`,** because the client router runs a bundled script only once.
