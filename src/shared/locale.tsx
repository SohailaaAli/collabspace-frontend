import { useSyncExternalStore } from 'react';
import { Select } from './ui/controls';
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
const englishKeys = new Map(
  Object.entries(translations.en).map(([key, value]) => [
    value,
    key as keyof typeof translations.en,
  ]),
);

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, getLocale);
  return {
    locale,
    localize: (message: string | undefined) => {
      const key = message && englishKeys.get(message);
      return key ? translations[locale][key] : message;
    },
    t: (key: keyof typeof translations.en) => translations[locale][key],
  };
}
export function LanguageSelect() {
  const { locale, t } = useLocale();
  return (
    <Select
      value={locale}
      label={t('language')}
      variant="compact"
      onChange={(e) => setLocale(e.currentTarget.value)}
    >
      <option value="en" lang="en">
        English
      </option>
      <option value="ar" lang="ar">
        العربية
      </option>
      <option value="fr" lang="fr">
        Français
      </option>
    </Select>
  );
}
