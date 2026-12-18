"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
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
  tr: (en: string, vi: string) => string;
  formatDate: (value: Date | string) => string;
  formatDateTime: (value: Date | string) => string;
  formatCurrency: (amount: number, currencyOverride?: string) => string;
  setPersonalLocale: (next: LocaleCode | null) => Promise<void>;
  setPreviewLocale: (next: LocaleCode | null) => void;
}

export function localizeText(locale: LocaleCode, en: string, vi: string): string {
  return locale === "vi" ? vi : en;
}

interface I18nProviderContextValue {
  orgLocale: LocaleCode;
  userLocale: LocaleCode | null;
  allowGuestPreview: boolean;
  timezone: string;
  currency: string;
  dateFormat: string;
  timeFormat: string;
  setPersonalLocale: (next: LocaleCode | null) => Promise<void>;
  setPreviewLocale: (next: LocaleCode | null) => void;
}

const I18nContext = createContext<I18nProviderContextValue | null>(null);
const LOCAL_LOCALE_KEY = "velora:locale-preview";
const localeListeners = new Set<() => void>();
let savedLocaleSnapshot: LocaleCode | null = null;
let hasHydratedLocale = false;

function subscribeSavedLocale(listener: () => void): () => void {
  localeListeners.add(listener);
  return () => localeListeners.delete(listener);
}

function readSavedLocale(): LocaleCode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_LOCALE_KEY);
    return isSupportedLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

function getClientSavedLocale(): LocaleCode | null {
  if (!hasHydratedLocale) {
    hasHydratedLocale = true;
    savedLocaleSnapshot = readSavedLocale();
  }
  return savedLocaleSnapshot;
}

function getServerSavedLocale(): LocaleCode | null {
  return null;
}

function noopSubscribe(): () => void {
  return () => {};
}

function getNullSavedLocale(): LocaleCode | null {
  return null;
}

function persistSavedLocale(next: LocaleCode | null): void {
  hasHydratedLocale = true;
  savedLocaleSnapshot = next;
  if (typeof window === "undefined") return;
  try {
    if (next) {
      window.localStorage.setItem(LOCAL_LOCALE_KEY, next);
    } else {
      window.localStorage.removeItem(LOCAL_LOCALE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
  for (const listener of localeListeners) {
    listener();
  }
}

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

  const setPreviewLocale = useCallback(
    (next: LocaleCode | null) => {
      setOptimistic({ scopeKey, value: next });
      persistSavedLocale(next);
    },
    [scopeKey],
  );

  const setPersonalLocale = useCallback(
    async (next: LocaleCode | null) => {
      const previousOptimistic = optimistic;
      const previousSaved = readSavedLocale();
      setOptimistic({ scopeKey, value: next });
      persistSavedLocale(next);
      try {
        await apiFetch("/api/organization/me/preferences", {
          method: "PATCH",
          tenantSlug,
          body: { preferredLocale: next },
        });
        await onUserLocaleUpdated?.();
      } catch (error) {
        setOptimistic(previousOptimistic);
        persistSavedLocale(previousSaved);
        throw error;
      }
    },
    [onUserLocaleUpdated, optimistic, scopeKey, tenantSlug],
  );

  const value = useMemo<I18nProviderContextValue>(
    () => ({
      orgLocale,
      userLocale: resolvedUserLocale,
      allowGuestPreview: rawUserLocale === undefined,
      timezone,
      currency,
      dateFormat,
      timeFormat,
      setPersonalLocale,
      setPreviewLocale,
    }),
    [
      orgLocale,
      resolvedUserLocale,
      rawUserLocale,
      timezone,
      currency,
      dateFormat,
      timeFormat,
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
  const {
    orgLocale,
    userLocale,
    allowGuestPreview,
    timezone,
    currency,
    dateFormat,
    timeFormat,
    setPersonalLocale,
    setPreviewLocale,
  } = ctx;

  // Each consumer resolves the guest locale only after it has hydrated, so a
  // dehydrated Suspense boundary never renders a different locale than SSR.
  const savedGuestLocale = useSyncExternalStore(
    allowGuestPreview ? subscribeSavedLocale : noopSubscribe,
    allowGuestPreview ? getClientSavedLocale : getNullSavedLocale,
    getServerSavedLocale,
  );

  const locale: LocaleCode =
    userLocale ??
    (allowGuestPreview && savedGuestLocale ? savedGuestLocale : orgLocale);

  useEffect(() => {
    const meta = SUPPORTED_LOCALES.find((item) => item.code === locale);
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
      document.documentElement.dir = meta?.dir ?? "ltr";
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

  const tr = useCallback(
    (en: string, vi: string) => (locale === "vi" ? vi : en),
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

  return useMemo<I18nContextValue>(
    () => ({
      locale,
      orgLocale,
      userLocale,
      timezone,
      currency,
      dateFormat,
      timeFormat,
      t,
      tr,
      formatDate,
      formatDateTime,
      formatCurrency,
      setPersonalLocale,
      setPreviewLocale,
    }),
    [
      locale,
      orgLocale,
      userLocale,
      timezone,
      currency,
      dateFormat,
      timeFormat,
      t,
      tr,
      formatDate,
      formatDateTime,
      formatCurrency,
      setPersonalLocale,
      setPreviewLocale,
    ],
  );
}
