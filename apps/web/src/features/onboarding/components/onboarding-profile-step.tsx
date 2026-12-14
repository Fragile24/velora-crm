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
import { AvatarUploadField } from "@/components/crm/avatar-upload-field";
import { useI18n } from "@/lib/i18n/i18n-context";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import {
  ONBOARDING_HINT_CLASS,
  ONBOARDING_INPUT_CLASS,
  ONBOARDING_LABEL_CLASS,
  ONBOARDING_SELECT_CONTENT_CLASS,
  ONBOARDING_SELECT_ITEM_CLASS,
  ONBOARDING_SELECT_TRIGGER_CLASS,
} from "../onboarding-form-styles";
import type { OnboardingProfileValues } from "../onboarding.types";

const WORKSPACE_DEFAULT_VALUE = "__workspace__";

export function OnboardingProfileStep({
  values,
  onChange,
}: {
  values: OnboardingProfileValues;
  onChange: <K extends keyof OnboardingProfileValues>(
    field: K,
    value: OnboardingProfileValues[K],
  ) => void;
}) {
  const { t } = useI18n();

  const localeItems = useMemo(
    () => [
      {
        value: WORKSPACE_DEFAULT_VALUE,
        label: t("onboarding.profile.workspaceDefault"),
      },
      ...SUPPORTED_LOCALES.map((item) => ({
        value: item.code,
        label: `${item.nativeName} (${item.name})`,
      })),
    ],
    [t],
  );

  const selectedLocale = values.preferredLocale || WORKSPACE_DEFAULT_VALUE;

  return (
    <div className="space-y-6">
      <AvatarUploadField
        value={values.avatarUrl}
        name={values.name}
        onChange={(value) => onChange("avatarUrl", value)}
      />

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.profile.fullName")}
            </FieldLabel>
            <Input
              name="name"
              value={values.name}
              onValueChange={(value) => onChange("name", value)}
              autoComplete="name"
              placeholder={t("onboarding.profile.fullNamePlaceholder")}
              required
              className={ONBOARDING_INPUT_CLASS}
            />
          </Field>

          <Field name="preferredLocale">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.profile.language")}
            </FieldLabel>
            <Select
              items={localeItems}
              value={selectedLocale}
              onValueChange={(next) => {
                if (typeof next !== "string") return;
                onChange(
                  "preferredLocale",
                  next === WORKSPACE_DEFAULT_VALUE ? "" : next,
                );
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
                {localeItems.map((item) => (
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

          <Field name="jobTitle">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.profile.jobTitle")}
            </FieldLabel>
            <Input
              name="jobTitle"
              value={values.jobTitle}
              onValueChange={(value) => onChange("jobTitle", value)}
              autoComplete="organization-title"
              placeholder={t("onboarding.profile.jobTitlePlaceholder")}
              className={ONBOARDING_INPUT_CLASS}
            />
          </Field>

          <Field name="department">
            <FieldLabel className={ONBOARDING_LABEL_CLASS}>
              {t("onboarding.profile.department")}
            </FieldLabel>
            <Input
              name="department"
              value={values.department}
              onValueChange={(value) => onChange("department", value)}
              autoComplete="organization"
              placeholder={t("onboarding.profile.departmentPlaceholder")}
              className={ONBOARDING_INPUT_CLASS}
            />
          </Field>
        </div>
      </div>

      <p className={ONBOARDING_HINT_CLASS}>{t("onboarding.profile.hint")}</p>
    </div>
  );
}
