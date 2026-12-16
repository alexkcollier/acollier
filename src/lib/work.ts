import type { MarkdownHeading } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import {
  aboutPath,
  contactPath,
  homePath,
  workPath,
  type Locale,
} from './i18n';
import type { CatalogEntry, SiteMap } from './references';

export type WorkEntry = CollectionEntry<'work_en'> | CollectionEntry<'work_fr'>;

export interface WorkPageProps {
  entry: WorkEntry;
  /** True when a French page is showing the English document. */
  isFallback: boolean;
}

/** Links translations (D-011); the slug stands in until every document has a key. */
export function keyOf(entry: WorkEntry): string {
  return entry.data.translationKey ?? entry.id;
}

const tierRank = { featured: 0, standard: 1, archive: 2 } as const;

/** Featured first, then standard, then the archive; `order` within a tier. */
function byReadingOrder(a: WorkEntry, b: WorkEntry): number {
  return (
    tierRank[a.data.tier ?? 'standard'] - tierRank[b.data.tier ?? 'standard'] ||
    (a.data.order ?? Infinity) - (b.data.order ?? Infinity) ||
    a.data.title.localeCompare(b.data.title)
  );
}

/**
 * A locale's case studies, in reading order. French gets every French
 * document, plus the English one for any `translationKey` French lacks.
 */
export async function getWorkPages(locale: Locale): Promise<WorkPageProps[]> {
  const english = await getCollection('work_en');
  const localized = locale === 'fr' ? await getCollection('work_fr') : english;
  const localizedKeys = new Set(localized.map(keyOf));

  return [
    ...localized.map((entry) => ({ entry, isFallback: false })),
    ...english
      .filter((entry) => !localizedKeys.has(keyOf(entry)))
      .map((entry) => ({ entry, isFallback: true })),
  ].sort((a, b) => byReadingOrder(a.entry, b.entry));
}

export async function getWorkPaths(locale: Locale) {
  const pages = await getWorkPages(locale);

  return pages.map((props) => ({ params: { slug: props.entry.id }, props }));
}

export interface WorkLink {
  href: string;
  title: string;
}

/** The case studies before and after this one, in reading order. */
export async function getNeighbours(
  entry: WorkEntry,
  locale: Locale,
): Promise<{ previous?: WorkLink; next?: WorkLink }> {
  const pages = await getWorkPages(locale);
  const index = pages.findIndex((page) => page.entry.id === entry.id);
  const link = (page?: WorkPageProps) =>
    page && {
      href: `${workPath[locale]}${page.entry.id}/`,
      title: page.entry.data.title,
    };

  return { previous: link(pages[index - 1]), next: link(pages[index + 1]) };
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
  const candidates = await getCollection(
    other === 'en' ? 'work_en' : 'work_fr',
  );
  const match = candidates.find(
    (candidate) => keyOf(candidate) === keyOf(entry),
  );

  return `${workPath[other]}${match?.id ?? entry.id}/`;
}

const sectionsOf = (entry: WorkEntry) =>
  // Markdown entries always carry headings; the store types metadata loosely.
  ((entry.rendered?.metadata?.headings ?? []) as MarkdownHeading[]).filter(
    ({ depth }) => depth === 2,
  );

/**
 * Everything the assistant can link to, at its address in this locale.
 *
 * The assistant names sections by their English ids, whatever the language.
 * Translations keep the same sections in the same order, so a section's
 * position finds its English name. One that doesn't line up has no names, and
 * links to its sections go to the top of the page.
 */
export async function getSiteMap(locale: Locale): Promise<SiteMap> {
  const pages = await getWorkPages(locale);
  const english = new Map(
    (await getCollection('work_en')).map((entry) => [keyOf(entry), entry]),
  );

  const work = pages.map(({ entry }): CatalogEntry => {
    const key = keyOf(entry);
    const sections = sectionsOf(entry);
    const names = sectionsOf(english.get(key) ?? entry);

    return {
      key,
      href: `${workPath[locale]}${entry.id}/`,
      sections:
        names.length === sections.length
          ? sections.map(({ slug }, index) => ({
              id: slug,
              name: names[index]!.slug,
            }))
          : [],
    };
  });

  return {
    work,
    pages: {
      home: homePath[locale],
      work: workPath[locale],
      about: aboutPath[locale],
      contact: contactPath[locale],
    },
  };
}
