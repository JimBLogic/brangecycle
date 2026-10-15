export type Theme = 'light' | 'dark';
export const THEME_KEY = 'brangecycle:theme';
const THEME_EVENT = 'brangecycle:theme-change';

export function resolveTheme(saved: string | null, prefersLight: boolean): Theme {
  return saved === 'light' || saved === 'dark' ? saved : prefersLight ? 'light' : 'dark';
}

// Runs in <head> before paint, including when persistent storage is unavailable.
export const THEME_BOOTSTRAP = "(()=>{let saved=null;try{saved=localStorage.getItem('brangecycle:theme')}catch{}const explicit=saved==='light'||saved==='dark';const light=window.matchMedia('(prefers-color-scheme: light)').matches;document.documentElement.dataset.theme=explicit?saved:light?'light':'dark';document.documentElement.dataset.themePreference=explicit?'explicit':'system'})()";

export function getThemeSnapshot(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === 'light' || theme === 'dark' ? theme : resolveTheme(null, window.matchMedia('(prefers-color-scheme: light)').matches);
}

export function getServerThemeSnapshot(): Theme { return 'dark'; }

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themePreference = 'explicit';
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* Keep the choice for this session. */ }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function subscribeTheme(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: light)');
  const onSystemChange = () => {
    if (document.documentElement.dataset.themePreference !== 'explicit') {
      document.documentElement.dataset.theme = media.matches ? 'light' : 'dark';
      onChange();
    }
  };
  const onStorageChange = (event: StorageEvent) => {
    if (event.key !== THEME_KEY && event.key !== null) return;
    const saved = event.key === null ? null : event.newValue;
    document.documentElement.dataset.theme = resolveTheme(saved, media.matches);
    document.documentElement.dataset.themePreference = saved === 'light' || saved === 'dark' ? 'explicit' : 'system';
    onChange();
  };
  media.addEventListener('change', onSystemChange);
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener('storage', onStorageChange);
  return () => {
    media.removeEventListener('change', onSystemChange);
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener('storage', onStorageChange);
  };
}
