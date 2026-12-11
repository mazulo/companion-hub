import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LOCALES, type Locale, matchLocale, pickLocale, STRINGS, type Strings } from "./strings.ts";

const LOCALE_KEY = "companion_hub:v1:locale";

type LocaleContextValue = {
  locale: Locale;
  t: Strings;
  setLocale: (locale: Locale) => void;
};

type InternalLocaleContextValue = LocaleContextValue & {
  overrideRef: { current: Locale | null };
};

const LocaleContext = createContext<InternalLocaleContextValue | null>(null);

function initialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_KEY);
    if (saved && (LOCALES as readonly string[]).includes(saved)) return saved as Locale;
  } catch {
    // Storage blocked. Fall back to the browser language.
  }
  return pickLocale(navigator.languages ?? [navigator.language]);
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const overrideRef = useRef<Locale | null>(null);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // Not persisted, still applied for this session.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = overrideRef.current ?? locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, t: STRINGS[locale], setLocale, overrideRef }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/**
 * Matches the UI locale to an open guide's language when the app has strings for it,
 * falling back to the user's app locale without changing their saved preference.
 */
export function LocaleOverride({ language, children }: { language: string; children: ReactNode }) {
  const parent = useContext(LocaleContext);
  if (!parent) throw new Error("LocaleOverride must be used inside LocaleProvider");
  const matched = matchLocale(language);
  const locale = matched ?? parent.locale;

  useEffect(() => {
    parent.overrideRef.current = matched ?? null;
    document.documentElement.lang = locale;
    return () => {
      parent.overrideRef.current = null;
      document.documentElement.lang = parent.locale;
    };
  }, [locale, matched, parent]);

  const value = useMemo(
    () => (matched && matched !== parent.locale ? { ...parent, locale: matched, t: STRINGS[matched] } : parent),
    [matched, parent],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside LocaleProvider");
  return value;
}
