"use client";

import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { AlertCircleIcon, CheckIcon, ChevronDownIcon } from "lucide-react";
import { useMemo } from "react";
import type { OrganizationRole } from "@/features/organization/organization.types";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  ONBOARDING_HINT_CLASS,
  ONBOARDING_LABEL_CLASS,
  ONBOARDING_SELECT_CONTENT_CLASS,
  ONBOARDING_SELECT_ITEM_CLASS,
  ONBOARDING_SELECT_TRIGGER_CLASS,
  ONBOARDING_TEXTAREA_CLASS,
} from "../onboarding-form-styles";
import type { OnboardingTeamValues } from "../onboarding.types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function OnboardingTeamStep({
  values,
  roles,
  onChange,
}: {
  values: OnboardingTeamValues;
  roles: OrganizationRole[];
  onChange: <K extends keyof OnboardingTeamValues>(
    field: K,
    value: OnboardingTeamValues[K],
  ) => void;
}) {
  const { t } = useI18n();

  const parsed = useMemo(() => {
    const tokens = values.emails
      .split(/[\n,;]+/)
      .map((entry) => entry.trim())
      .filter(Boolean);
    const valid = new Set<string>();
    const invalid: string[] = [];
    for (const token of tokens) {
      if (EMAIL_PATTERN.test(token)) {
        valid.add(token.toLowerCase());
      } else {
        invalid.push(token);
      }
    }
    return { validCount: valid.size, invalid };
  }, [values.emails]);

  const roleItems = useMemo(
    () =>
      roles.map((role) => ({
        value: role.id,
        label: role.isSystem
          ? role.name
          : `${role.name} (${t("onboarding.team.customRoleSuffix")})`,
      })),
    [roles, t],
  );

  return (
    <div className="space-y-5">
      <Field name="inviteEmails">
        <FieldLabel className={ONBOARDING_LABEL_CLASS}>
          {t("onboarding.team.emails")}
        </FieldLabel>
        <FieldDescription className={ONBOARDING_HINT_CLASS}>
          {t("onboarding.team.emailsHint")}
        </FieldDescription>
        <Textarea
          name="inviteEmails"
          autoResize
          rows={4}
          value={values.emails}
          onValueChange={(value) => onChange("emails", value)}
          placeholder={t("onboarding.team.emailsPlaceholder")}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={`${ONBOARDING_TEXTAREA_CLASS} font-mono text-xs leading-6`}
        />
      </Field>

      {parsed.validCount > 0 || parsed.invalid.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          {parsed.validCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <CheckIcon
                className="h-3.5 w-3.5 text-[var(--accent-text)]"
                aria-hidden="true"
              />
              {t("onboarding.team.readyCount", { count: parsed.validCount })}
            </span>
          ) : null}
          {parsed.invalid.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <AlertCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {t("onboarding.team.invalidCount", {
                count: parsed.invalid.length,
              })}
            </span>
          ) : null}
        </div>
      ) : null}

      {roleItems.length > 0 ? (
        <Field name="roleId">
          <FieldLabel className={ONBOARDING_LABEL_CLASS}>
            {t("onboarding.team.role")}
          </FieldLabel>
          <Select
            items={roleItems}
            value={values.roleId}
            onValueChange={(next) => {
              if (typeof next === "string" && next) {
                onChange("roleId", next);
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
              {roleItems.map((item) => (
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
      ) : null}
    </div>
  );
}
