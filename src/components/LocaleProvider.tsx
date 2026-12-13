"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { APP_LOCALE_STORAGE_KEY, getAppLocale, type AppLocale } from "@/lib/locale";

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(getAppLocale());

  useEffect(() => {
    const saved = window.localStorage.getItem(APP_LOCALE_STORAGE_KEY);
    const nextLocale: AppLocale = saved === "ta" || saved === "en" ? saved : getAppLocale();
    setLocaleState(nextLocale);
  }, []);

  const setLocale = (nextLocale: AppLocale) => {
    setLocaleState(nextLocale);
    window.localStorage.setItem(APP_LOCALE_STORAGE_KEY, nextLocale);
    document.documentElement.lang = nextLocale;
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useAppLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useAppLocale must be used inside LocaleProvider");
  return context;
}
