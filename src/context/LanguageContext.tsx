import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { localizeContent } from '@/i18n/content';
import type { Language } from '@/types';
import { translations, type TranslationKey } from '@/i18n/translations';

interface LanguageContextValue {
  language: Language;
  setLanguage: (l: Language) => void;
  t: (key: TranslationKey) => string;
  l: (value: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem('skillo-language');

    if (saved === 'en' || saved === 'ru' || saved === 'kk') {
      return saved;
    }
  } catch {
    // Use English if localStorage is unavailable.
  }

  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;

    try {
      localStorage.setItem('skillo-language', language);
    } catch {
      // Language switching remains available.
    }
  }, [language]);

  const t = useCallback(
    (key: TranslationKey) =>
      translations[language][key] ?? translations.en[key] ?? key,
    [language]
  );

  const l = useCallback((value: string) => localizeContent(value, language), [language]);

  const value = useMemo(
    () => ({ language, setLanguage, t, l }),
    [language, t, l]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);

  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }

  return ctx;
}