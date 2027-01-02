import { createInstance } from 'i18next';
import type en from './locales/en.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

/** Every file in `locales/` is a language, named by its code. English fills any gap. */
const files = import.meta.glob<typeof en>('./locales/*.json', { eager: true, import: 'default' });
const resources = Object.fromEntries(
  Object.entries(files).map(([path, translation]) => [
    path.slice('./locales/'.length, -'.json'.length),
    { translation },
  ]),
);

const i18n = createInstance();
// read once: changing the browser's language takes effect on the next load
void i18n.init({
  resources,
  lng: navigator.language,
  fallbackLng: 'en',
  initAsync: false,
  // React already escapes what it shows
  interpolation: { escapeValue: false },
});
document.documentElement.lang = i18n.resolvedLanguage ?? 'en';

export const t = i18n.t.bind(i18n);
