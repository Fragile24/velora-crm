"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api-client";
import {
  formatOrgCurrency,
  formatOrgDate,
  isSupportedLocale,
  type LocaleCode,
  SUPPORTED_LOCALES,
} from "./locales";
import {
  MESSAGES,
  type TranslationKey,
  type TranslationParams,
} from "./messages";

interface I18nProviderProps {
  orgLocale: string | null | undefined;
  userLocale: string | null | undefined;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  timeFormat?: string;
  tenantSlug: string;
  onUserLocaleUpdated?: () => Promise<void>;
  children: ReactNode;
}

interface I18nContextValue {
  locale: LocaleCode;
  orgLocale: LocaleCode;
  userLocale: LocaleCode | null;
  timezone: string;
  currency: string;
  dateFormat: string;
  timeFormat: string;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  formatDate: (value: Date | string) => string;
  formatDateTime: (value: Date | string) => string;
  formatCurrency: (amount: number, currencyOverride?: string) => string;
  setPersonalLocale: (next: LocaleCode | null) => Promise<void>;
  setPreviewLocale: (next: LocaleCode | null) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const LOCAL_LOCALE_KEY = "velora:locale-preview";

export function I18nProvider({
  orgLocale: rawOrgLocale,
  userLocale: rawUserLocale,
  timezone = "UTC",
  currency = "USD",
  dateFormat = "YYYY-MM-DD",
  timeFormat = "24h",
  tenantSlug,
  onUserLocaleUpdated,
  children,
}: I18nProviderProps) {
  const scopeKey = `${tenantSlug}:${rawUserLocale ?? ""}`;
  const [optimistic, setOptimistic] = useState<{
    scopeKey: string;
    value: LocaleCode | null;
  } | null>(null);

  const orgLocale: LocaleCode = isSupportedLocale(rawOrgLocale)
    ? rawOrgLocale
    : "en";

  const resolvedUserLocale: LocaleCode | null =
    optimistic && optimistic.scopeKey === scopeKey
      ? optimistic.value
      : isSupportedLocale(rawUserLocale)
        ? rawUserLocale
        : null;

  const locale: LocaleCode = resolvedUserLocale ?? orgLocale;

  useEffect(() => {
    const meta = SUPPORTED_LOCALES.find((item) => item.code === locale);
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
      document.documentElement.dir = meta?.dir ?? "ltr";
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LOCAL_LOCALE_KEY, locale);
    }
  }, [locale]);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => {
      const template = MESSAGES[locale][key] ?? MESSAGES.en[key] ?? key;
      if (!params) return template;
      return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        params[name] !== undefined ? String(params[name]) : match,
      );
    },
    [locale],
  );

  const formatDate = useCallback(
    (value: Date | string) =>
      formatOrgDate(value, { locale, timezone, dateFormat }),
    [locale, timezone, dateFormat],
  );

  const formatDateTime = useCallback(
    (value: Date | string) =>
      formatOrgDate(value, {
        locale,
        timezone,
        dateFormat,
        includeTime: true,
        timeFormat,
      }),
    [locale, timezone, dateFormat, timeFormat],
  );

  const formatCurrency = useCallback(
    (amount: number, currencyOverride?: string) =>
      formatOrgCurrency(amount, currencyOverride ?? currency, locale),
    [currency, locale],
  );

  const setPreviewLocale = useCallback(
    (next: LocaleCode | null) => {
      setOptimistic({ scopeKey, value: next });
    },
    [scopeKey],
  );

  const setPersonalLocale = useCallback(
    async (next: LocaleCode | null) => {
      setOptimistic({ scopeKey, value: next });
      await apiFetch("/api/organization/me/preferences", {
        method: "PATCH",
        tenantSlug,
        body: { preferredLocale: next },
      });
      await onUserLocaleUpdated?.();
    },
    [onUserLocaleUpdated, scopeKey, tenantSlug],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      orgLocale,
      userLocale: resolvedUserLocale,
      timezone,
      currency,
      dateFormat,
      timeFormat,
      t,
      formatDate,
      formatDateTime,
      formatCurrency,
      setPersonalLocale,
      setPreviewLocale,
    }),
    [
      locale,
      orgLocale,
      resolvedUserLocale,
      timezone,
      currency,
      dateFormat,
      timeFormat,
      t,
      formatDate,
      formatDateTime,
      formatCurrency,
      setPersonalLocale,
      setPreviewLocale,
    ],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used inside I18nProvider");
  }
  return ctx;
}
