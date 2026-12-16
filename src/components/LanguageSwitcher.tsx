import { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { languageNames } from '@/i18n/translations';
import { Languages } from 'lucide-react';
import type { Language } from '@/types';

const codes: Language[] = ['en', 'ru', 'kk'];

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-1 rounded-xl bg-gray-100 p-1">
      <Languages className="ml-1.5 h-4 w-4 text-ink-muted" />
      {codes.map((code) => (
        <button
          key={code}
          onClick={() => setLanguage(code)}
          className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition ${
            language === code
              ? 'bg-white text-primary-700 shadow-soft'
              : 'text-ink-muted hover:text-ink'
          }`}
          aria-pressed={language === code}
          title={languageNames[code]}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

export function LanguageSetting() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div>
      <p className="label flex items-center gap-2">
        <Languages className="h-4 w-4 text-primary-600" />
        {t('settings.language')}
      </p>
      <p className="mb-3 text-xs text-ink-muted">{t('settings.languageHint')}</p>
      <div className="grid grid-cols-3 gap-2">
        {codes.map((code) => (
          <button
            key={code}
            onClick={() => setLanguage(code)}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              language === code
                ? 'border-primary-500 bg-primary-50 text-primary-700 ring-2 ring-primary-200'
                : 'border-gray-200 bg-white text-ink hover:border-primary-300'
            }`}
            aria-pressed={language === code}
          >
            {languageNames[code]}
          </button>
        ))}
      </div>
    </div>
  );
}
