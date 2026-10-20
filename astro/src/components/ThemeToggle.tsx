import { Toggle } from '@base-ui/react/toggle';
import { useEffect, useState } from 'react';
import './ThemeToggle.css';

type Theme = 'light' | 'dark';

interface Props {
  /** "Switch to {mode} mode", with `{mode}` replaced by `light` or `dark`. */
  switchToMode: string;
  light: string;
  dark: string;
}

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem('theme');

    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Storage unavailable; fall through to the OS preference.
  }

  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;

  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Privacy modes that block storage still get the switch for this visit.
  }
}

/**
 * Light/dark switch. Renders no icon until mounted: the inline head script
 * has already pinned the theme, and a server-rendered guess could disagree.
 */
export default function ThemeToggle({ switchToMode, light, dark }: Props) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => setTheme(readTheme()), []);

  const next = theme === 'dark' ? light : dark;

  return (
    <Toggle
      className="theme-toggle"
      pressed={theme === 'dark'}
      onPressedChange={(pressed) => {
        const value: Theme = pressed ? 'dark' : 'light';

        applyTheme(value);
        setTheme(value);
      }}
      aria-label={switchToMode.replace('{mode}', next)}
      disabled={theme === null}
    >
      {theme && (
        <svg
          className="theme-toggle__icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          {theme === 'dark' ? (
            // Lucide `moon`
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          ) : (
            // Lucide `sun`
            <>
              <circle
                cx="12"
                cy="12"
                r="4"
              />
              <path d="M12 2v2M12 20v2m-7.07-2.93 1.41-1.41M17.66 6.34l1.41-1.41M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41" />
            </>
          )}
        </svg>
      )}
    </Toggle>
  );
}
