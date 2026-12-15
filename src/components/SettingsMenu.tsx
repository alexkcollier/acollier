import { Popover } from '@base-ui/react/popover';
import { navigate } from 'astro:transitions/client';
import { useState, type MouseEvent } from 'react';
import { localeName, locales, type Locale } from '../lib/i18n';
import { applyTheme, readTheme, type Theme } from '../lib/theme';
import './SettingsMenu.css';

interface Props {
  locale: Locale;
  /** This page in each language. */
  hrefs: Record<Locale, string>;
  labels: {
    settings: string;
    language: string;
    theme: string;
    light: string;
    dark: string;
  };
}

/** Lucide `sun` and `moon`. */
const themeIcon: Record<Theme, string> = {
  light:
    'M16 12a4 4 0 1 1-8 0a4 4 0 0 1 8 0M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
  dark: 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401',
};

/** As long as the thumb takes to slide (`--duration-slow`). */
const SLIDE_TIME = 200;

/** Language and theme, behind the navbar's settings button. */
export default function SettingsMenu({ locale, hrefs, labels }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [isSwitchingLocale, setIsSwitchingLocale] = useState(false);
  const otherLocale = locales.find((option) => option !== locale)!;
  const shownLocale = isSwitchingLocale ? otherLocale : locale;

  /** Lets the thumb finish sliding before the page changes under it. */
  function switchLocale(event: MouseEvent<HTMLAnchorElement>) {
    // Opening it in a new tab or window is the browser's business.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();

    if (!isSwitchingLocale) {
      setIsSwitchingLocale(true);
      setTimeout(() => navigate(hrefs[otherLocale]), SLIDE_TIME);
    }
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';

    applyTheme(next);
    setTheme(next);
  }

  return (
    <Popover.Root
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);

        // Read on opening: the OS preference may have changed since.
        if (open) {
          setTheme(readTheme());
        }
      }}
    >
      <Popover.Trigger
        className="navbar__button"
        aria-label={labels.settings}
      >
        <svg
          className="navbar__icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          {/* Lucide `settings-2` */}
          <path d="M14 17H5M19 7h-9" />
          <circle
            cx="17"
            cy="17"
            r="3"
          />
          <circle
            cx="7"
            cy="7"
            r="3"
          />
        </svg>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          className="settings-menu__positioner"
          side="bottom"
          align="end"
          sideOffset={16}
        >
          <Popover.Popup
            className="settings-menu"
            aria-label={labels.settings}
          >
            <span
              className="settings-menu__label"
              aria-hidden="true"
            >
              {labels.language}
            </span>
            {/* Each control has two options, so pressing anywhere on it
                switches to the other one. */}
            <a
              className="settings-menu__control"
              href={hrefs[otherLocale]}
              hrefLang={otherLocale}
              lang={otherLocale}
              aria-label={localeName[otherLocale]}
              title={localeName[otherLocale]}
              data-side={shownLocale === locales[0] ? 'start' : 'end'}
              onClick={switchLocale}
            >
              {locales.map((option) => (
                <span
                  key={option}
                  className="settings-menu__option"
                  data-on={option === shownLocale}
                >
                  {option.toUpperCase()}
                </span>
              ))}
            </a>

            <span
              className="settings-menu__label"
              aria-hidden="true"
            >
              {labels.theme}
            </span>
            <button
              type="button"
              role="switch"
              className="settings-menu__control"
              aria-checked={theme === 'dark'}
              aria-label={`${labels.theme}: ${labels.dark}`}
              data-side={theme === 'dark' ? 'end' : 'start'}
              onClick={toggleTheme}
            >
              {(['light', 'dark'] as const).map((option) => (
                <span
                  key={option}
                  className="settings-menu__option"
                  data-on={option === theme}
                >
                  <svg
                    className="settings-menu__icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d={themeIcon[option]} />
                  </svg>
                </span>
              ))}
            </button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
