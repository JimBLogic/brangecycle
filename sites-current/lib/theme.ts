export type Theme = 'light' | 'dark';
export const THEME_KEY = 'brangecycle:theme';
const THEME_EVENT = 'brangecycle:theme-change';

export function resolveTheme(saved: string | null): Theme {
  return saved === 'light' || saved === 'dark' ? saved : 'dark';
}

// Runs in <head> before paint, including when persistent storage is unavailable.
export const THEME_BOOTSTRAP = "(()=>{let saved=null;try{saved=localStorage.getItem('brangecycle:theme')}catch{}const explicit=saved==='light'||saved==='dark';document.documentElement.dataset.theme=explicit?saved:'dark';document.documentElement.dataset.themePreference=explicit?'explicit':'default'})()";

export function getThemeSnapshot(): Theme {
  const theme = document.documentElement.dataset.theme;
  return resolveTheme(theme ?? null);
}

export function getServerThemeSnapshot(): Theme { return 'dark'; }

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themePreference = 'explicit';
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* Keep the choice for this session. */ }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function subscribeTheme(onChange: () => void) {
  const onStorageChange = (event: StorageEvent) => {
    if (event.key !== THEME_KEY && event.key !== null) return;
    const saved = event.key === null ? null : event.newValue;
    document.documentElement.dataset.theme = resolveTheme(saved);
    document.documentElement.dataset.themePreference = saved === 'light' || saved === 'dark' ? 'explicit' : 'default';
    onChange();
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener('storage', onStorageChange);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener('storage', onStorageChange);
  };
}
