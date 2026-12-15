import { Popover } from '@base-ui/react/popover';
import { useState } from 'react';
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

/** Language and theme, behind the navbar's settings button. */
export default function SettingsMenu({ locale, hrefs, labels }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme | null>(null);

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
            <div
              className="settings-menu__control"
              role="group"
              aria-label={labels.language}
            >
              {locales.map((option) => (
                <a
                  key={option}
                  className="settings-menu__option"
                  href={hrefs[option]}
                  hrefLang={option}
                  lang={option}
                  aria-current={option === locale ? 'true' : 'false'}
                  aria-label={localeName[option]}
                  title={localeName[option]}
                  onClick={() => setIsOpen(false)}
                >
                  {option.toUpperCase()}
                </a>
              ))}
            </div>

            <span
              className="settings-menu__label"
              aria-hidden="true"
            >
              {labels.theme}
            </span>
            <div
              className="settings-menu__control"
              role="group"
              aria-label={labels.theme}
            >
              {(['light', 'dark'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  className="settings-menu__option"
                  aria-label={labels[option]}
                  aria-pressed={option === theme}
                  title={labels[option]}
                  onClick={() => {
                    applyTheme(option);
                    setTheme(option);
                  }}
                >
                  <svg
                    className="settings-menu__icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d={themeIcon[option]} />
                  </svg>
                </button>
              ))}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
