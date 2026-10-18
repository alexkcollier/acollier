# Case study frontmatter: draft schema

**Status: draft for review.** Implements [D-013](./DECISIONS.md#d-013) (structured frontmatter), [D-011](./DECISIONS.md#d-011) (`translationKey`) and [D-014](./DECISIONS.md#d-014) (archive tier). Once agreed, this replaces the schema in the Nuxt app's `content.config.ts` and the prototype's `astro/src/content.config.ts`.

## Fields

| Field             | Status   | Type                                    | Consumers                            | Notes                                                                                                           |
| ----------------- | -------- | --------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `title`           | existing | string                                  | everywhere                           |                                                                                                                 |
| `description`     | existing | string, ≤ 160 chars                     | `<meta>`, Open Graph                 | Stays a one-line tagline for search and sharing; `summary` is the substantive one                               |
| `translationKey`  | **new**  | kebab-case string                       | locale switcher, fallback, assistant | Same value in both languages. Convention: the English slug                                                      |
| `tier`            | **new**  | `'featured' \| 'standard' \| 'archive'` | home, work index, assistant          | **Replaces `featured`.** `standard` covers future work that is neither                                          |
| `order`           | existing | number                                  | work index                           | Sort within a tier                                                                                              |
| `summary`         | **new**  | string, 2–3 sentences                   | cards, case study header, assistant  | The answer up front. For the newer studies, a condensed TL;DR; for the archive, it supplies what the body lacks |
| `role`            | **new**  | string                                  | header, cards, assistant             | Short: "Designer and primary frontend developer"                                                                |
| `company`         | **new**  | `{ name, url? }`                        | header, assistant                    | The employer or client the work was for                                                                         |
| `period`          | **new**  | `{ start: 'YYYY-MM', end?: 'YYYY-MM' }` | header, ordering, assistant          | Machine-readable; displayed per locale. No `end` means ongoing                                                  |
| `outcomes`        | **new**  | string[], 1–3 items                     | cards, header, assistant             | Short, card-ready lines. Not metrics unless the metric is real                                                  |
| `featureImage`    | existing | path                                    | cards, Open Graph                    |                                                                                                                 |
| `featureImageAlt` | **new**  | string                                  | cards, Open Graph                    | Missing today: every feature image renders without alt text                                                     |
| `tags`            | existing | string[]                                | work index filtering, assistant      | Consider a fixed vocabulary                                                                                     |
| `tools`           | existing | `{ name, img, href }[]`                 | "Built with" list                    | See open question 3                                                                                             |
| `links`           | existing | `{ title, href }[]`, optional           | sidebar                              |                                                                                                                 |

## Schema

```ts
const caseStudy = z.object({
  title: z.string(),
  description: z.string().max(160),
  translationKey: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  tier: z.enum(['featured', 'standard', 'archive']),
  order: z.number().int().optional(),
  summary: z.string(),
  role: z.string(),
  company: z.object({ name: z.string(), url: z.string().url().optional() }),
  period: z.object({
    start: z.string().regex(/^\d{4}-\d{2}$/),
    end: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional(),
  }),
  outcomes: z.array(z.string()).min(1).max(3),
  featureImage: z.string(),
  featureImageAlt: z.string(),
  tags: z.array(z.string()),
  tools: z.array(
    z.object({ name: z.string(), img: z.string(), href: z.string() }),
  ),
  links: z.array(z.object({ title: z.string(), href: z.string() })).optional(),
});
```

## Examples

Values marked `# TODO` are my reading of the body and need confirming.

**Featured: Agentic Analysis Report** (`content/en/work/agentic-analysis-report.md`)

```yaml
title: Agentic Analysis Report
description: AI-generated CX report including an agentic chat interface
translationKey: agentic-analysis-report
tier: featured
order: 0
summary: >-
  An LLM-generated written analysis of customer feedback, grounded in Keatext's
  NLP pipeline: summary, key topics, recommendations and a roadmap, with
  filtering, PDF export and an agentic chat for querying the data. I designed it
  end to end and led its frontend development.
role: Designer and primary frontend developer
company: { name: Keatext, url: https://www.keatext.ai } # TODO confirm URL
period: { start: '2025-07', end: '2026-05' } # TODO: "Q3 2025" start; end when you left?
outcomes:
  - A marquee feature for demos and industry events
  - The strongest beta reception of any feature launched during my time at Keatext
featureImage: /images/agentic-analysis-report/agentic-report-thumbnail.png
featureImageAlt: The Agentic Analysis Report showing a generated summary and topic breakdown # TODO
tags: [Design, Development, AI]
tools: [...] # unchanged
```

**Archive: Schedio** (`content/en/work/schedio.md`)

```yaml
title: 'Schedio: A Vue design system'
description: A design system and component library for Spartan Bio
translationKey: schedio
tier: archive
order: 4
summary: >-
  A Vue component library and design system I initiated and built at Spartan
  Bioscience: design tokens with Theo, a documented component library in
  Storybook, and a v1 shipped in a couple of months, then maintained for two
  years.
role: UX/UI Design Lead # TODO: from the résumé; is it the right framing here?
company: { name: Spartan Bioscience }
period: { start: '2018-01', end: '2020-01' } # TODO: the body says "maintained for two years"; dates unknown
outcomes:
  - The foundation for Spartan's Vue corporate site and internal tools
  - Its tokens and patterns informed the WPF and React Native platforms
featureImage: /images/schedio/schedio-feature.png
featureImageAlt: Schedio component documentation in Storybook # TODO
tags: [Design, Development, Design System]
tools: [...] # unchanged
links: [...] # unchanged
```

## Open questions

1. **Body duplication.** The newer studies state role, stack and timeline as prose under "Context". Once the header renders them from frontmatter, should that prose come out of the body?
2. **Internal links in bodies** are hard-coded English paths (`/work/focus-recommendations` in the Agentic Analysis Report). They break in French (D-011) and when slugs change. They could become typed references (`work:focus-recommendations`, Q-008) resolved through `translationKey`.
3. **Tools are repeated** with the same icon and URL in every file. A shared registry (`tools: [react, typescript, figma]`) would remove the duplication and drift.
4. **Does `company` cover agency work?** At Volume7, the client and the employer differ. It might need `client` as well.
