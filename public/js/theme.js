const THEME_KEY = 'ledgerly.theme';
const THEME_COLORS = { light: '#f3f6fa', dark: '#08121f' };
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

// What the screen shows now: light or dark.
export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

// What the user picked: light, dark, or auto (follow the computer). Nothing saved = auto.
export function getThemeChoice() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'auto';
  } catch (error) {
    return 'auto';
  }
}

function paint(choice) {
  const theme = choice === 'auto' ? (systemDark.matches ? 'dark' : 'light') : choice;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
  return theme;
}

export function applyTheme(choice, { persist = true } = {}) {
  const next = choice === 'dark' || choice === 'light' ? choice : 'auto';
  if (persist) {
    try {
      if (next === 'auto') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch (error) { /* storage unavailable */ }
  }
  const theme = paint(next);
  window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme, choice: next } }));
  return theme;
}

export function initTheme() {
  return paint(getThemeChoice());
}

// Auto: the computer switched light/dark (e.g. at sunset).
systemDark.addEventListener('change', () => {
  if (getThemeChoice() === 'auto') applyTheme('auto', { persist: false });
});

// Keep a second tab in sync if the theme is changed in another window.
window.addEventListener('storage', (event) => {
  if (event.key !== THEME_KEY) return;
  applyTheme(event.newValue || 'auto', { persist: false });
});
