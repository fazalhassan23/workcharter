import { useSyncExternalStore } from 'react';
import { t } from '../i18n.js';

export const THEMES = {
  system: t('theme.system'),
  light: t('theme.light'),
  dark: t('theme.dark'),
};

/** Remembered in the browser; `public/theme.js` applies it. */
export function chooseTheme(theme: string) {
  if (theme === 'system') localStorage.removeItem('theme');
  else localStorage.setItem('theme', theme);
  window.dispatchEvent(new Event('themechange'));
}

function subscribe(changed: () => void) {
  window.addEventListener('themechange', changed);
  return () => window.removeEventListener('themechange', changed);
}

export const useTheme = () =>
  useSyncExternalStore(subscribe, () => localStorage.getItem('theme') ?? 'system');
