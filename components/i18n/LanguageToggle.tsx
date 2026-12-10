'use client';

import { useLanguage } from '@/components/i18n/LanguageProvider';

/** Shows the other language's name; one tap switches the words on the page. */
export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <button
      type="button"
      lang={lang === 'en' ? 'ml' : 'en'}
      onClick={() => setLang(lang === 'en' ? 'ml' : 'en')}
      className={`rounded-full border border-ink/20 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-butter ${className}`}
    >
      {t('otherLanguage')}
    </button>
  );
}
