import { Menu } from '@base-ui/react/menu';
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

/** Lucide `check`; CSS shows it on the item in effect. */
const check = (
  <svg
    className="settings-menu__check"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** Language and theme, behind the navbar's settings button. */
export default function SettingsMenu({ locale, hrefs, labels }: Props) {
  const [theme, setTheme] = useState<Theme | null>(null);

  return (
    <Menu.Root
      modal={false}
      onOpenChange={(open) => {
        // Read on opening: the OS preference may have changed since.
        if (open) {
          setTheme(readTheme());
        }
      }}
    >
      <Menu.Trigger
        className="navbar__button"
        aria-label={labels.settings}
      >
        <svg
          className="navbar__icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          {/* Lucide `settings` */}
          <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0a2.34 2.34 0 0 0 3.319 1.915a2.34 2.34 0 0 1 2.33 4.033a2.34 2.34 0 0 0 0 3.831a2.34 2.34 0 0 1-2.33 4.033a2.34 2.34 0 0 0-3.319 1.915a2.34 2.34 0 0 1-4.659 0a2.34 2.34 0 0 0-3.32-1.915a2.34 2.34 0 0 1-2.33-4.033a2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
          <circle
            cx="12"
            cy="12"
            r="3"
          />
        </svg>
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          className="settings-menu__positioner"
          side="bottom"
          align="end"
          sideOffset={16}
        >
          <Menu.Popup className="settings-menu">
            <Menu.Group>
              <Menu.GroupLabel className="settings-menu__label">
                {labels.language}
              </Menu.GroupLabel>

              {locales.map((option) => (
                <Menu.LinkItem
                  key={option}
                  className="settings-menu__item"
                  href={hrefs[option]}
                  hrefLang={option}
                  lang={option}
                  aria-current={option === locale ? 'true' : 'false'}
                  closeOnClick
                >
                  {localeName[option]}
                  {check}
                </Menu.LinkItem>
              ))}
            </Menu.Group>

            <Menu.Separator className="settings-menu__separator" />

            <Menu.Group>
              <Menu.GroupLabel className="settings-menu__label">
                {labels.theme}
              </Menu.GroupLabel>

              <Menu.RadioGroup
                value={theme}
                onValueChange={(value: Theme) => {
                  applyTheme(value);
                  setTheme(value);
                }}
              >
                {(['light', 'dark'] as const).map((option) => (
                  <Menu.RadioItem
                    key={option}
                    className="settings-menu__item"
                    value={option}
                  >
                    {labels[option]}
                    {check}
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
