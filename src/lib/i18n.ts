import en from '../i18n/en';
import fr from '../i18n/fr';

export const locales = ['en', 'fr'] as const;

export type Locale = (typeof locales)[number];

// The French table is cast to the English one's type, so English defines the
// keys. French-only keys (`common.postTranslationMissing`) have to be cast.
type Messages = typeof en;

/** Dotted paths to every string in the table, e.g. `'work.builtWith'`. */
export type MessageKey<T = Messages> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${MessageKey<T[K]>}`;
}[keyof T & string];

const messages: Record<Locale, object> = { en, fr };

/** Looks up a string, falling back to English when the locale lacks it. */
export function t(locale: Locale, key: MessageKey): string {
  return lookup(messages[locale], key) ?? lookup(messages.en, key) ?? key;
}

function lookup(table: unknown, key: string): string | undefined {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === 'object'
          ? (node as Record<string, unknown>)[part]
          : undefined,
      table,
    );

  return typeof value === 'string' ? value : undefined;
}

export const homePath: Record<Locale, string> = { en: '/', fr: '/fr/' };

/** The same page in each locale; the segments differ, so this is a lookup, not a prefix. */
export const workPath: Record<Locale, string> = {
  en: '/work/',
  fr: '/fr/projets/',
};

export const aboutPath: Record<Locale, string> = {
  en: '/about/',
  fr: '/fr/a-propos/',
};

/** The contact form, at the foot of About. */
export const contactPath: Record<Locale, string> = {
  en: `${aboutPath.en}#contact`,
  fr: `${aboutPath.fr}#contact`,
};

/** Each locale's name in its own language, for the language switch. */
export const localeName: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
};

/** "Jul 2025 – May 2026", or "… – present" for ongoing work. */
export function formatPeriod(
  { start, end }: { start: string; end?: string },
  locale: Locale,
): string {
  const format = new Intl.DateTimeFormat(htmlLang[locale], {
    month: 'short',
    year: 'numeric',
  });
  const month = (value: string) => format.format(new Date(`${value}-01T12:00`));

  return `${month(start)} – ${end ? month(end) : t(locale, 'work.present')}`;
}

export const htmlLang: Record<Locale, string> = {
  en: 'en-CA',
  fr: 'fr-CA',
};
