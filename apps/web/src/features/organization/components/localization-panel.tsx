"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, ChevronDownIcon, GlobeIcon, PaletteIcon, SparklesIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ThemeModeSelector } from "@/components/crm/theme-toggle";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  COMMON_TIMEZONES,
  DATE_FORMAT_OPTIONS,
  FISCAL_MONTH_OPTIONS,
  formatOrgCurrency,
  formatOrgDate,
  type LocaleCode,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
  TIME_FORMAT_OPTIONS,
  WEEK_START_OPTIONS,
} from "@/lib/i18n/locales";
import { useTenant } from "@/lib/tenant-context";
import { updateOrganizationSettings } from "../organization.api";
import type { OrganizationSettings } from "../organization.types";

const ORG_LOCALE_ITEMS = SUPPORTED_LOCALES.map((item) => ({
  value: item.code,
  label: `${item.nativeName} — ${item.name}`,
}));

interface LocalizationPanelProps {
  settings: OrganizationSettings;
  onUpdated: (next: OrganizationSettings) => void;
}

export function LocalizationPanel({
  settings,
  onUpdated,
}: LocalizationPanelProps) {
  const { tenantSlug, can, refreshWorkspace } = useTenant();
  const { t, userLocale, setPersonalLocale } = useI18n();
  const canEditOrg = can("organization:update");

  const [defaultLocale, setDefaultLocale] = useState(settings.defaultLocale);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [defaultCurrency, setDefaultCurrency] = useState(
    settings.defaultCurrency,
  );
  const [dateFormat, setDateFormat] = useState(settings.dateFormat);
  const [timeFormat, setTimeFormat] = useState(settings.timeFormat);
  const [weekStartsOn, setWeekStartsOn] = useState(
    String(settings.weekStartsOn),
  );
  const [fiscalYearStartMonth, setFiscalYearStartMonth] = useState(
    String(settings.fiscalYearStartMonth),
  );
  const [savingOrg, setSavingOrg] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const personalItems = [
    { value: "__org__", label: t("org.localization.followOrg") },
    ...ORG_LOCALE_ITEMS,
  ];

  const handlePersonalLocaleChange = async (value: string) => {
    setSavingPersonal(true);
    try {
      const next = value === "__org__" ? null : (value as LocaleCode);
      await setPersonalLocale(next);
      toast.success("Personal language preference updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update language",
      );
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleSaveOrg = async (event: FormEvent) => {
    event.preventDefault();
    if (!canEditOrg) return;
    setError(null);
    setSavingOrg(true);
    try {
      const updated = await updateOrganizationSettings(tenantSlug, {
        defaultLocale,
        timezone,
        defaultCurrency,
        dateFormat,
        timeFormat,
        weekStartsOn: Number(weekStartsOn),
        fiscalYearStartMonth: Number(fiscalYearStartMonth),
      });
      onUpdated(updated);
      await refreshWorkspace();
      toast.success("Organization language & regional defaults saved");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save localization settings",
      );
    } finally {
      setSavingOrg(false);
    }
  };

  const previewLocale = (
    userLocale ?? defaultLocale
  ) as LocaleCode;
  const sampleDate = new Date("2026-12-08T14:35:00.000Z");

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="personal-lang-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2
              id="personal-lang-heading"
              className="flex items-center gap-2 text-base font-semibold text-slate-900"
            >
              <GlobeIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
              {t("org.localization.personalTitle")}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {t("org.localization.personalSubtitle")}
            </p>
          </div>

          <div className="w-full sm:w-72">
            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Interface Language
              </FieldLabel>
              <Select
                items={personalItems}
                value={userLocale ?? "__org__"}
                disabled={savingPersonal}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) {
                    void handlePersonalLocaleChange(next);
                  }
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {personalItems.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {item.label}
                      <SelectItemIndicator>
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <PaletteIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Appearance Theme
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Follow your operating system automatically, or pin light or dark
              mode for this workspace.
            </p>
          </div>
          <ThemeModeSelector />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="org-localization-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2"
        >
          <div className="border-b border-slate-200 pb-4">
            <h2
              id="org-localization-heading"
              className="text-base font-semibold text-slate-900"
            >
              {t("org.localization.orgTitle")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t("org.localization.orgSubtitle")}
            </p>
          </div>

          {!canEditOrg ? (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
              {t("org.readonlyNotice")}
            </p>
          ) : null}

          <form
            onSubmit={handleSaveOrg}
            aria-labelledby="org-localization-heading"
            className="mt-5 space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Organization Default Language
                </FieldLabel>
                <Select
                  items={ORG_LOCALE_ITEMS}
                  value={defaultLocale}
                  disabled={!canEditOrg}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) {
                      setDefaultLocale(next);
                    }
                  }}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {ORG_LOCALE_ITEMS.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Default Currency
                </FieldLabel>
                <Select
                  items={[...SUPPORTED_CURRENCIES]}
                  value={defaultCurrency}
                  disabled={!canEditOrg}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) {
                      setDefaultCurrency(next);
                    }
                  }}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {SUPPORTED_CURRENCIES.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field>
              <FieldLabel className="text-xs font-medium text-slate-700">
                Primary Timezone (IANA)
              </FieldLabel>
              <Select
                items={[...COMMON_TIMEZONES]}
                value={timezone}
                disabled={!canEditOrg}
                onValueChange={(next) => {
                  if (typeof next === "string" && next) setTimezone(next);
                }}
              >
                <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                  <SelectValue />
                  <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {COMMON_TIMEZONES.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                    >
                      {item.label}
                      <SelectItemIndicator>
                        <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription className="text-xs text-slate-500">
                Used for audit trails, invitation expiration dates, and meeting
                schedules.
              </FieldDescription>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Date Format
                </FieldLabel>
                <Select
                  items={[...DATE_FORMAT_OPTIONS]}
                  value={dateFormat}
                  disabled={!canEditOrg}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) setDateFormat(next);
                  }}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {DATE_FORMAT_OPTIONS.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Time Format
                </FieldLabel>
                <Select
                  items={[...TIME_FORMAT_OPTIONS]}
                  value={timeFormat}
                  disabled={!canEditOrg}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) setTimeFormat(next);
                  }}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {TIME_FORMAT_OPTIONS.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  First Day of Week
                </FieldLabel>
                <Select
                  items={[...WEEK_START_OPTIONS]}
                  value={weekStartsOn}
                  disabled={!canEditOrg}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) setWeekStartsOn(next);
                  }}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {WEEK_START_OPTIONS.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel className="text-xs font-medium text-slate-700">
                  Fiscal Year Starts
                </FieldLabel>
                <Select
                  items={[...FISCAL_MONTH_OPTIONS]}
                  value={fiscalYearStartMonth}
                  disabled={!canEditOrg}
                  onValueChange={(next) => {
                    if (typeof next === "string" && next) {
                      setFiscalYearStartMonth(next);
                    }
                  }}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100">
                    <SelectValue />
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                    {FISCAL_MONTH_OPTIONS.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-slate-700 data-highlighted:bg-slate-100"
                      >
                        {item.label}
                        <SelectItemIndicator>
                          <CheckIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {error ? (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            ) : null}

            {canEditOrg ? (
              <div className="flex justify-end border-t border-slate-200 pt-4">
                <Button
                  type="submit"
                  disabled={savingOrg}
                  className="inline-flex h-9 items-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {savingOrg ? "Saving…" : t("org.localization.save")}
                </Button>
              </div>
            ) : null}
          </form>
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <SparklesIcon className="h-4 w-4 text-blue-700" aria-hidden="true" />
            {t("org.localization.previewTitle")}
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Real-time formatting sample using{" "}
            <span className="font-mono font-medium text-slate-800">
              {previewLocale}
            </span>{" "}
            and{" "}
            <span className="font-mono font-medium text-slate-800">
              {timezone}
            </span>
            .
          </p>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <dt className="text-xs font-medium text-slate-500">
                Sample Timestamp
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                {formatOrgDate(sampleDate, {
                  locale: previewLocale,
                  timezone,
                  dateFormat,
                  includeTime: true,
                  timeFormat,
                })}
              </dd>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <dt className="text-xs font-medium text-slate-500">
                Sample Deal Value
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                {formatOrgCurrency(148500, defaultCurrency, previewLocale)}
              </dd>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <dt className="text-xs font-medium text-slate-500">
                Fiscal Year & Week
              </dt>
              <dd className="mt-0.5 text-xs font-medium text-slate-800">
                Starts{" "}
                {
                  FISCAL_MONTH_OPTIONS.find(
                    (m) => m.value === fiscalYearStartMonth,
                  )?.label
                }{" "}
                · Week begins{" "}
                {WEEK_START_OPTIONS.find((w) => w.value === weekStartsOn)?.label}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
