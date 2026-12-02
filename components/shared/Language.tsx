"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Globe2 } from "lucide-react";
import { localeCookie, type Locale } from "@/lib/i18n/locale";
import { translate, translateTerm, type Translate } from "@/lib/i18n/messages";

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translate;
  term: (name: string) => string;
  number: (value: number) => string;
} | null>(null);

export function LocaleProvider({ initial, children }: { initial: Locale; children: ReactNode }) {
  const [locale, setLocale] = useState(initial);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translate(locale)("Research Atlas");
  }, [locale]);
  const value = useMemo(() => {
    const numberFormat = new Intl.NumberFormat(locale);
    return {
      locale,
      setLocale: (next: Locale) => {
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${localeCookie}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
        setLocale(next);
      },
      t: translate(locale),
      term: (name: string) => translateTerm(locale, name),
      number: (value: number) => numberFormat.format(value),
    };
  }, [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("Locale provider is required.");
  return context;
}

export function LanguageSwitch() {
  const { locale, setLocale, t } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  return <div className="language-switch" role="group" aria-label={t("Language")}>
    <Globe2 size={14} aria-hidden="true" />
    <button type="button" lang="en" aria-label="English" aria-pressed={locale === "en"} disabled={!ready} onClick={() => setLocale("en")}>EN</button>
    <button type="button" lang="zh-CN" aria-label="简体中文" aria-pressed={locale === "zh-CN"} disabled={!ready} onClick={() => setLocale("zh-CN")}>中文</button>
  </div>;
}
