"use client";

import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  COMMON_TIMEZONES,
  DATE_FORMAT_OPTIONS,
  formatOrgCurrency,
  formatOrgDate,
  SUPPORTED_CURRENCIES,
} from "@/lib/i18n/locales";
import {
  ONBOARDING_HINT_CLASS,
  ONBOARDING_INPUT_CLASS,
  ONBOARDING_LABEL_CLASS,
  ONBOARDING_SELECT_CONTENT_CLASS,
  ONBOARDING_SELECT_ITEM_CLASS,
  ONBOARDING_SELECT_TRIGGER_CLASS,
} from "../onboarding-form-styles";
import type { OnboardingWorkspaceValues } from "../onboarding.types";

const PREVIEW_SAMPLE_DATE = new Date("2026-12-13T14:30:00Z");

export function OnboardingWorkspaceStep({
  values,
  onChange,
}: {
  values: OnboardingWorkspaceValues;
  onChange: <K extends keyof OnboardingWorkspaceValues>(
    field: K,
    value: OnboardingWorkspaceValues[K],
  ) => void;
}) {
  const { t, locale } = useI18n();

  const timezoneItems = useMemo(() => {
    const base = [...COMMON_TIMEZONES] as { value: string; label: string }[];
    if (
      values.timezone &&
      !base.some((item) => item.value === values.timezone)
    ) {
      return [{ value: values.timezone, label: values.timezone }, ...base];
    }
    return base;
  }, [values.timezone]);

  const currencyItems = useMemo(() => [...SUPPORTED_CURRENCIES], []);
  const dateFormatItems = useMemo(() => [...DATE_FORMAT_OPTIONS], []);

  const previewCurrency = formatOrgCurrency(
    values.defaultCurrency === "VND" ? 25000000 : 12500,
    values.defaultCurrency,
    locale,
  );
  const previewDate = formatOrgDate(PREVIEW_SAMPLE_DATE, {
    locale,
    timezone: values.timezone,
    dateFormat: values.dateFormat,
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="workspaceName" className="sm:col-span-2">
          <FieldLabel className={ONBOARDING_LABEL_CLASS}>
            {t("onboarding.workspace.name")}
          </FieldLabel>
          <Input
            name="workspaceName"
            value={values.name}
            onValueChange={(value) => onChange("name", value)}
            autoComplete="organization"
            placeholder={t("onboarding.workspace.namePlaceholder")}
            required
            className={ONBOARDING_INPUT_CLASS}
          />
        </Field>

        <Field name="website">
          <FieldLabel className={ONBOARDING_LABEL_CLASS}>
            {t("onboarding.workspace.website")}
          </FieldLabel>
          <Input
            name="website"
            type="url"
            value={values.website}
            onValueChange={(value) => onChange("website", value)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://company.com"
            className={ONBOARDING_INPUT_CLASS}
          />
        </Field>

        <Field name="industry">
          <FieldLabel className={ONBOARDING_LABEL_CLASS}>
            {t("onboarding.workspace.industry")}
          </FieldLabel>
          <Input
            name="industry"
            value={values.industry}
            onValueChange={(value) => onChange("industry", value)}
            placeholder={t("onboarding.workspace.industryPlaceholder")}
            className={ONBOARDING_INPUT_CLASS}
          />
        </Field>
      </div>

      <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {t("onboarding.workspace.regionalHeading")}
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="timezone" className="sm:col-span-2">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.workspace.timezone")}
            </FieldLabel>
            <Select
              items={timezoneItems}
              value={values.timezone}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("timezone", next);
                }
              }}
            >
              <SelectTrigger className={ONBOARDING_SELECT_TRIGGER_CLASS}>
                <span className="truncate">
                  <SelectValue />
                </span>
                <ChevronDownIcon
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent
                sideOffset={4}
                className={ONBOARDING_SELECT_CONTENT_CLASS}
              >
                {timezoneItems.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className={ONBOARDING_SELECT_ITEM_CLASS}
                  >
                    <span className="truncate">{item.label}</span>
                    <SelectItemIndicator>
                      <CheckIcon
                        className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field name="defaultCurrency">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.workspace.currency")}
            </FieldLabel>
            <Select
              items={currencyItems}
              value={values.defaultCurrency}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("defaultCurrency", next);
                }
              }}
            >
              <SelectTrigger className={ONBOARDING_SELECT_TRIGGER_CLASS}>
                <span className="truncate">
                  <SelectValue />
                </span>
                <ChevronDownIcon
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent
                sideOffset={4}
                className={ONBOARDING_SELECT_CONTENT_CLASS}
              >
                {currencyItems.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className={ONBOARDING_SELECT_ITEM_CLASS}
                  >
                    <span className="truncate">{item.label}</span>
                    <SelectItemIndicator>
                      <CheckIcon
                        className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field name="dateFormat">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.workspace.dateFormat")}
            </FieldLabel>
            <Select
              items={dateFormatItems}
              value={values.dateFormat}
              onValueChange={(next) => {
                if (typeof next === "string" && next) {
                  onChange("dateFormat", next);
                }
              }}
            >
              <SelectTrigger className={ONBOARDING_SELECT_TRIGGER_CLASS}>
                <span className="truncate">
                  <SelectValue />
                </span>
                <ChevronDownIcon
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </SelectTrigger>
              <SelectContent
                sideOffset={4}
                className={ONBOARDING_SELECT_CONTENT_CLASS}
              >
                {dateFormatItems.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className={ONBOARDING_SELECT_ITEM_CLASS}
                  >
                    <span className="truncate">{item.label}</span>
                    <SelectItemIndicator>
                      <CheckIcon
                        className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-inset)] px-3 py-2 text-xs">
          <span className="text-[var(--text-muted)]">
            {t("onboarding.workspace.previewLabel")}
          </span>
          <span className="font-mono text-[var(--text-primary)]">
            {previewCurrency} · {previewDate}
          </span>
        </div>
      </div>

      <p className={ONBOARDING_HINT_CLASS}>{t("onboarding.workspace.hint")}</p>
    </div>
  );
}
