export type Theme = 'light' | 'dark';

/** The theme in effect: the saved choice, or the OS preference. */
export function readTheme(): Theme {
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

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;

  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Privacy modes that block storage still get the switch for this visit.
  }
}
