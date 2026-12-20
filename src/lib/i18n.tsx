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

export const LANG_STORAGE_KEY = 'bondhumela_lang';
export const LANG_EXPLICIT_KEY = 'bondhumela_lang_explicit';
const warnedMissingKeys = new Set<string>();

export type TranslateFn = (
  key: TranslationKey | (string & {}),
  fallbackOrVars?: string | Record<string, string | number>,
  vars?: Record<string, string | number>,
) => string;

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode, options?: { explicit?: boolean }) => void;
  t: TranslateFn;
  formatNumber: (value: number) => string;
  formatTime: (ms: number) => string;
  dir: 'ltr' | 'rtl';
}

export function hasExplicitLanguageChoice(): boolean {
  try {
    return localStorage.getItem(LANG_EXPLICIT_KEY) === '1';
  } catch {
    return false;
  }
}

export function getInitialLanguage(fallback?: LanguageCode): LanguageCode {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as LanguageCode | null;
    const isExplicit = localStorage.getItem(LANG_EXPLICIT_KEY) === '1';
    if (saved && TRANSLATIONS[saved]) {
      // Ignore stale 'bn' default from earlier versions unless the user explicitly picked it
      if (saved === 'bn' && !isExplicit) {
        return 'en';
      }
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  if (fallback && TRANSLATIONS[fallback] && fallback !== 'bn') {
    return fallback;
  }
  return 'en';
}

function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  let result = text;
  for (const [k, v] of Object.entries(vars)) {
    result = result.split(`{${k}}`).join(String(v));
  }
  return result;
}

/**
 * Converts a raw camelCase or snake_case translation key into a clean, readable
 * English fallback so raw keys like `adminMonetizationTab` never leak into UI.
 */
function humanizeTranslationKey(rawKey: string): string {
  const cleaned = rawKey
    .replace(/^admin([A-Z])/, '$1')
    .replace(/(Tab|Btn|Label|Title|Badge)$/, '')
    .replace(/[_.-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim();
  if (!cleaned) return 'Item';
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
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
      (language === 'bn' ? BN_TRANSLATIONS[typedKey] : undefined);

    if (translated) {
      return interpolate(translated, vars);
    }

    if (import.meta.env.DEV && !warnedMissingKeys.has(`${language}:${key}`)) {
      warnedMissingKeys.add(`${language}:${key}`);
      console.warn(`[i18n] Missing translation key "${key}" for language "${language}"`);
    }

    return interpolate(explicitFallback ?? humanizeTranslationKey(key), vars);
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
  const [language, setLanguageState] = useState<LanguageCode>(() =>
    getInitialLanguage(initialLanguage),
  );

  useEffect(() => {
    if (!initialLanguage || !TRANSLATIONS[initialLanguage]) return;
    if (hasExplicitLanguageChoice()) return;
    if (initialLanguage === 'bn') return;
    setLanguageState(initialLanguage);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, initialLanguage);
    } catch {
      // ignore
    }
  }, [initialLanguage]);

  const setLanguage = useCallback(
    (lang: LanguageCode, options?: { explicit?: boolean }) => {
      if (!TRANSLATIONS[lang]) return;
      const markExplicit = options?.explicit !== false;
      setLanguageState(lang);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, lang);
        if (markExplicit) {
          localStorage.setItem(LANG_EXPLICIT_KEY, '1');
        }
      } catch {
        // ignore
      }
    },
    [],
  );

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
