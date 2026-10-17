import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * A local checkout of the content repo. Defaults to the clone `@nuxt/content`
 * caches under `.data/`; a production build would clone it here first, the
 * way `scripts/fetch-prompts.js` fetches prompts.
 */
const contentDir =
  process.env.CONTENT_DIR ??
  '../.data/content/github.com-alexkcollier-acollier-content-main/content';

/** Same shape as the Nuxt app's `content.config.ts`. */
const schema = z.object({
  title: z.string(),
  description: z.string(),
  featureImage: z.string(),
  order: z.number().optional(),
  tags: z.array(z.string()),
  featured: z.boolean().optional(),
  tools: z.array(
    z.object({
      name: z.string(),
      img: z.string(),
      href: z.string(),
    }),
  ),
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
