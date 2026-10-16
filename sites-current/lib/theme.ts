export type Theme = 'light' | 'dark';
export const THEME_KEY = 'brangecycle:theme';
const THEME_EVENT = 'brangecycle:theme-change';
export function resolveTheme(saved:string|null):Theme{return saved==='light'||saved==='dark'?saved:'dark';}
// Runs before paint. Browser/system preference never overrides the dark default.
export const THEME_BOOTSTRAP="(()=>{let saved=null;try{saved=localStorage.getItem('brangecycle:theme')}catch{}const explicit=saved==='light'||saved==='dark';document.documentElement.dataset.theme=explicit?saved:'dark';document.documentElement.dataset.themePreference=explicit?'explicit':'default'})()";
export function getThemeSnapshot():Theme{return resolveTheme(document.documentElement.dataset.theme??null);}
export function getServerThemeSnapshot():Theme{return 'dark';}
export function setTheme(theme:Theme){document.documentElement.dataset.theme=theme;document.documentElement.dataset.themePreference='explicit';try{localStorage.setItem(THEME_KEY,theme);}catch{}window.dispatchEvent(new Event(THEME_EVENT));}
export function subscribeTheme(onChange:()=>void){const onStorageChange=(event:StorageEvent)=>{if(event.key!==THEME_KEY&&event.key!==null)return;const saved=event.key===null?null:event.newValue;document.documentElement.dataset.theme=resolveTheme(saved);document.documentElement.dataset.themePreference=saved==='light'||saved==='dark'?'explicit':'default';onChange();};window.addEventListener(THEME_EVENT,onChange);window.addEventListener('storage',onStorageChange);return()=>{window.removeEventListener(THEME_EVENT,onChange);window.removeEventListener('storage',onStorageChange);};}

export function resetThemePreference(){let removed=true;try{localStorage.removeItem(THEME_KEY);}catch{removed=false;}document.documentElement.dataset.theme='dark';document.documentElement.dataset.themePreference='default';window.dispatchEvent(new Event(THEME_EVENT));return removed;}
