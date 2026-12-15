import { existsSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * A local checkout of the content repo: `CONTENT_DIR` if set, else a sibling
 * checkout (`../acollier-content`), else the clone `scripts/fetch-content.js`
 * makes, which is what Netlify builds from.
 */
const siblingCheckout = '../../acollier-content/content';
const contentDir =
  process.env.CONTENT_DIR ??
  (existsSync(siblingCheckout)
    ? siblingCheckout
    : '../.data/content-repo/content');

// Astro only warns about a missing folder, and would build a site with no work.
if (!existsSync(contentDir)) {
  throw new Error(
    `No content at ${contentDir}. Run \`node scripts/fetch-content.js\` from the repo root.`,
  );
}

const schema = z.object({
  title: z.string(),
  // The new frontmatter schema (docs/redesign/frontmatter-schema.md),
  // optional until acollier-content#3 lands.
  translationKey: z.string().optional(),
  tier: z.enum(['featured', 'standard', 'archive']).optional(),
  summary: z.string().optional(),
  role: z.string().optional(),
  company: z.object({ name: z.string(), url: z.url().optional() }).optional(),
  period: z
    .object({
      start: z.string().regex(/^\d{4}-\d{2}$/),
      end: z
        .string()
        .regex(/^\d{4}-\d{2}$/)
        .optional(),
    })
    .optional(),
  outcomes: z.array(z.string()).optional(),
  featureImageAlt: z.string().optional(),
  description: z.string(),
  featureImage: z.string(),
  order: z.number().optional(),
  tags: z.array(z.string()),
  featured: z.boolean().optional(),
  // No longer shown (D-023); the content can drop it.
  tools: z
    .array(
      z.object({
        name: z.string(),
        img: z.string(),
        href: z.string(),
      }),
    )
    .optional(),
  links: z
    .array(
      z.object({
        title: z.string(),
        href: z.string(),
      }),
    )
    .optional(),
});

export const collections = {
  work_en: defineCollection({
    loader: glob({ pattern: '*.md', base: `${contentDir}/en/work` }),
    schema,
  }),
  work_fr: defineCollection({
    loader: glob({ pattern: '*.md', base: `${contentDir}/fr/work` }),
    schema,
  }),
};
