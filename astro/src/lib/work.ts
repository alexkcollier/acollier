import type { MarkdownHeading } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { workPath, type Locale } from './i18n';
import type { CatalogEntry } from './mock-agent';

export type WorkEntry = CollectionEntry<'work_en'> | CollectionEntry<'work_fr'>;

export interface WorkPageProps {
  entry: WorkEntry;
  /** True when a French page is showing the English document. */
  isFallback: boolean;
}

/**
 * Static paths for a locale's case studies. French gets every French
 * document, plus each English one with no French counterpart, so every
 * English slug also exists under `/fr/projets/`.
 */
export async function getWorkPaths(locale: Locale) {
  const english = await getCollection('work_en');
  const localized = locale === 'fr' ? await getCollection('work_fr') : english;
  const localizedIds = new Set(localized.map(({ id }) => id));

  const pages: WorkPageProps[] = [
    ...localized.map((entry) => ({ entry, isFallback: false })),
    ...english
      .filter(({ id }) => !localizedIds.has(id))
      .map((entry) => ({ entry, isFallback: true })),
  ];

  return pages.map((props) => ({ params: { slug: props.entry.id }, props }));
}

/**
 * The same case study in the other language: the document sharing its
 * `translationKey` (or, until every document has one, its slug), else the
 * English fallback page under the other locale's path.
 */
export async function getAlternateHref(
  entry: WorkEntry,
  locale: Locale,
): Promise<string> {
  const other: Locale = locale === 'en' ? 'fr' : 'en';
  const key = entry.data.translationKey ?? entry.id;
  const candidates = await getCollection(
    other === 'en' ? 'work_en' : 'work_fr',
  );
  const match = candidates.find(
    ({ id, data }) => (data.translationKey ?? id) === key,
  );

  return `${workPath[other]}${match?.id ?? entry.id}/`;
}

/** What the agent can show in a locale: every case study and its sections. */
export async function getCatalog(locale: Locale): Promise<CatalogEntry[]> {
  const paths = await getWorkPaths(locale);

  return paths.map(({ params, props: { entry } }) => ({
    href: `${workPath[locale]}${params.slug}/`,
    title: entry.data.title,
    slug: params.slug,
    // Markdown entries always carry headings; the store types metadata loosely.
    sections: ((entry.rendered?.metadata?.headings ?? []) as MarkdownHeading[])
      .filter(({ depth }) => depth === 2)
      .map(({ slug, text }) => ({ id: slug, title: text })),
  }));
}
