import { setLocale, useLocale } from '@/shared/locale';
import { Dropdown } from './overlays';

const languages = [
  { value: 'en', label: 'English', lang: 'en' },
  {
    value: 'ar',
    label: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629',
    lang: 'ar',
  },
  { value: 'fr', label: 'Fran\u00e7ais', lang: 'fr' },
] as const;

export function LanguageSwitcher() {
  const { locale, t } = useLocale();
  return (
    <Dropdown
      variant="language"
      label={t('language')}
      options={languages}
      value={locale}
      onChange={setLocale}
    />
  );
}
