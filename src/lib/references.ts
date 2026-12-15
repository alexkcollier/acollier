/**
 * The links an assistant's reply can make. It never writes a URL: it names
 * what it means, and the site finds the address in the visitor's language.
 *
 *   work:schedio            a case study, by `translationKey`
 *   work:schedio#outcome    one of its sections, by English heading id
 *   page:contact            one of the other pages
 *   open:work:schedio       the same, but the site goes there by itself
 *
 * The assistant learns these from `prompts/links.md` in the content repo.
 */

export interface CatalogEntry {
  key: string;
  href: string;
  /** Each section's id on this page, and the name the assistant uses. */
  sections: { id: string; name: string }[];
}

export interface SiteMap {
  work: CatalogEntry[];
  /** Hrefs of the pages that aren't case studies. */
  pages: Record<string, string>;
}

export interface ResolvedReference {
  href: string;
  /** The visitor asked to be taken there. */
  opens: boolean;
}

const OPEN = 'open:';

/**
 * Where a reference leads, or `null` if it isn't one the site knows, in which
 * case its text shows without a link. A section it doesn't know still leads
 * to the page.
 */
export function resolveReference(
  target: string,
  { work, pages }: SiteMap,
): ResolvedReference | null {
  const opens = target.startsWith(OPEN);
  const [, scheme, name, section] =
    (opens ? target.slice(OPEN.length) : target).match(
      /^(work|page):([\w-]+)(?:#([\w-]+))?$/,
    ) ?? [];

  if (scheme === 'page') {
    return Object.hasOwn(pages, name!) ? { href: pages[name!]!, opens } : null;
  }

  const entry = scheme && work.find(({ key }) => key === name);

  if (!entry) {
    return null;
  }

  const id = entry.sections.find((item) => item.name === section)?.id;

  return { href: id ? `${entry.href}#${id}` : entry.href, opens };
}

/** How the assistant refers to a page, for telling it where the visitor is. */
export function referenceTo(
  path: string,
  { work, pages }: SiteMap,
): string | undefined {
  const key = work.find(({ href }) => href === path)?.key;
  const page = Object.keys(pages).find((name) => pages[name] === path);

  if (key) {
    return `work:${key}`;
  }

  return page && `page:${page}`;
}

/** The first place a reply asks the site to open, once that link is complete. */
export function findOpening(reply: string, site: SiteMap): string | undefined {
  return [...reply.matchAll(/\]\((open:[^)\s]+)\)/g)]
    .map(([, target]) => resolveReference(target!, site)?.href)
    .find(Boolean);
}

/**
 * Markdown that's still arriving, tidied so that half-written syntax doesn't
 * flash by: an unfinished link shows its text, and open bold is closed.
 */
export function settleMarkdown(markdown: string): string {
  const withoutPartialLink = markdown.replace(
    /\[([^\][]*)(?:\](?:\([^)]*)?)?$/,
    '$1',
  );
  const lastBlock = withoutPartialLink.split(/\n\n/).at(-1)!;
  const isBoldOpen = lastBlock.split('**').length % 2 === 0;

  if (!isBoldOpen) {
    return withoutPartialLink;
  }

  return withoutPartialLink.endsWith('**')
    ? withoutPartialLink.slice(0, -2)
    : `${withoutPartialLink.trimEnd()}**`;
}
