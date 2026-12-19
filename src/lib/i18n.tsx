import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LanguageCode } from '../types/social';
import { formatRelativeTime, toBanglaDigits } from './bangla';
import {
  BN_TRANSLATIONS,
  EN_TRANSLATIONS,
  LANGUAGE_OPTIONS,
  LanguageOption,
  TRANSLATIONS,
  TranslationKey,
} from './translations';

export { LANGUAGE_OPTIONS };
export type { LanguageOption, TranslationKey };

const STORAGE_KEY = 'bondhumela_lang';
const warnedMissingKeys = new Set<string>();

export type TranslateFn = (
  key: TranslationKey | (string & {}),
  fallbackOrVars?: string | Record<string, string | number>,
  vars?: Record<string, string | number>,
) => string;

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslateFn;
  formatNumber: (value: number) => string;
  formatTime: (ms: number) => string;
  dir: 'ltr' | 'rtl';
}

function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  let result = text;
  for (const [k, v] of Object.entries(vars)) {
    result = result.split(`{${k}}`).join(String(v));
  }
  return result;
}

function createTranslator(language: LanguageCode): TranslateFn {
  const activeDict = TRANSLATIONS[language] || EN_TRANSLATIONS;
  return (key, fallbackOrVars, maybeVars) => {
    const vars = typeof fallbackOrVars === 'object' ? fallbackOrVars : maybeVars;
    const explicitFallback = typeof fallbackOrVars === 'string' ? fallbackOrVars : undefined;

    const typedKey = key as TranslationKey;
    const translated =
      activeDict[typedKey] ??
      (language === 'bn' ? BN_TRANSLATIONS[typedKey] : EN_TRANSLATIONS[typedKey]) ??
      EN_TRANSLATIONS[typedKey] ??
      BN_TRANSLATIONS[typedKey];

    if (translated) {
      return interpolate(translated, vars);
    }

    if (import.meta.env.DEV && !warnedMissingKeys.has(`${language}:${key}`)) {
      warnedMissingKeys.add(`${language}:${key}`);
      console.warn(`[i18n] Missing translation key "${key}" for language "${language}"`);
    }

    return interpolate(explicitFallback ?? key, vars);
  };
}

const defaultTranslator = createTranslator('en');

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: defaultTranslator,
  formatNumber: (value: number) => value.toLocaleString('en-US'),
  formatTime: (ms: number) => formatRelativeTime(ms, 'en'),
  dir: 'ltr',
});

export function LanguageProvider({
  initialLanguage,
  children,
}: {
  initialLanguage?: LanguageCode;
  children: React.ReactNode;
}) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
      // ignore storage errors
    }
    return initialLanguage && TRANSLATIONS[initialLanguage] ? initialLanguage : 'en';
  });

  useEffect(() => {
    if (!initialLanguage || !TRANSLATIONS[initialLanguage]) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved && TRANSLATIONS[saved]) {
        return;
      }
    } catch {
      // ignore
    }
    setLanguageState(initialLanguage);
    try {
      localStorage.setItem(STORAGE_KEY, initialLanguage);
    } catch {
      // ignore
    }
  }, [initialLanguage]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    if (!TRANSLATIONS[lang]) return;
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, []);

  const opt = LANGUAGE_OPTIONS.find((o) => o.code === language);
  const dir = opt?.dir || 'ltr';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const t = useMemo(() => createTranslator(language), [language]);

  const formatNumber = useCallback(
    (num: number) =>
      language === 'bn'
        ? toBanglaDigits(num)
        : num.toLocaleString(language === 'en' ? 'en-US' : language),
    [language],
  );

  const formatTime = useCallback(
    (ms: number) => formatRelativeTime(ms, language),
    [language],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t,
      formatNumber,
      formatTime,
      dir,
    }),
    [language, setLanguage, t, formatNumber, formatTime, dir],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
