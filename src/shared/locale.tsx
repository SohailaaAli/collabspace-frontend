import { useSyncExternalStore } from 'react';
import { translations } from './translations';
type Locale = keyof typeof translations;
const key = 'collabspace.locale';
const event = 'collabspace:locale';
let fallback: Locale = 'en';

function getLocale(): Locale {
  try {
    const value = localStorage.getItem(key);
    return value === 'ar' || value === 'fr' || value === 'en'
      ? value
      : fallback;
  } catch {
    return fallback;
  }
}
function subscribe(listener: () => void) {
  window.addEventListener(event, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(event, listener);
    window.removeEventListener('storage', listener);
  };
}
export function setLocale(value: string) {
  if (value !== 'en' && value !== 'ar' && value !== 'fr') return;
  fallback = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage is optional. */
  }
  window.dispatchEvent(new Event(event));
}
export type TranslationKey = keyof typeof translations.en;

export function isTranslationKey(value: string): value is TranslationKey {
  return Object.hasOwn(translations.en, value);
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, getLocale);
  return {
    locale,
    t: (key: TranslationKey) => translations[locale][key],
  };
}
