import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from './i18n';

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
