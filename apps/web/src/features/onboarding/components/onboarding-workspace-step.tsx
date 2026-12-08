"use client";

import { Input } from "@ui-sdk/react/input";
import {
  COMMON_TIMEZONES,
  DATE_FORMAT_OPTIONS,
  SUPPORTED_CURRENCIES,
} from "@/lib/i18n/locales";
import {
  ONBOARDING_HINT_CLASS,
  ONBOARDING_INPUT_CLASS,
  ONBOARDING_LABEL_CLASS,
  ONBOARDING_SELECT_CLASS,
} from "../onboarding-form-styles";
import type { OnboardingWorkspaceValues } from "../onboarding.types";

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
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="onboarding-workspace-name"
            className={ONBOARDING_LABEL_CLASS}
          >
            Workspace name
          </label>
          <Input
            id="onboarding-workspace-name"
            name="workspaceName"
            value={values.name}
            onValueChange={(value) => onChange("name", value)}
            autoComplete="organization"
            placeholder="Northstar Robotics"
            className={`mt-1.5 ${ONBOARDING_INPUT_CLASS}`}
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-workspace-website"
            className={ONBOARDING_LABEL_CLASS}
          >
            Website
          </label>
          <Input
            id="onboarding-workspace-website"
            name="website"
            type="url"
            value={values.website}
            onValueChange={(value) => onChange("website", value)}
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://company.com"
            className={`mt-1.5 ${ONBOARDING_INPUT_CLASS}`}
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-workspace-industry"
            className={ONBOARDING_LABEL_CLASS}
          >
            Industry
          </label>
          <Input
            id="onboarding-workspace-industry"
            name="industry"
            value={values.industry}
            onValueChange={(value) => onChange("industry", value)}
            placeholder="Manufacturing"
            className={`mt-1.5 ${ONBOARDING_INPUT_CLASS}`}
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-workspace-timezone"
            className={ONBOARDING_LABEL_CLASS}
          >
            Timezone
          </label>
          <select
            id="onboarding-workspace-timezone"
            name="timezone"
            value={values.timezone}
            onChange={(event) => onChange("timezone", event.target.value)}
            className={`mt-1.5 ${ONBOARDING_SELECT_CLASS}`}
          >
            {COMMON_TIMEZONES.map((timezone) => (
              <option key={timezone.value} value={timezone.value}>
                {timezone.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="onboarding-workspace-currency"
            className={ONBOARDING_LABEL_CLASS}
          >
            Default currency
          </label>
          <select
            id="onboarding-workspace-currency"
            name="defaultCurrency"
            value={values.defaultCurrency}
            onChange={(event) =>
              onChange("defaultCurrency", event.target.value)
            }
            className={`mt-1.5 ${ONBOARDING_SELECT_CLASS}`}
          >
            {SUPPORTED_CURRENCIES.map((currency) => (
              <option key={currency.value} value={currency.value}>
                {currency.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="onboarding-workspace-date-format"
            className={ONBOARDING_LABEL_CLASS}
          >
            Date format
          </label>
          <select
            id="onboarding-workspace-date-format"
            name="dateFormat"
            value={values.dateFormat}
            onChange={(event) => onChange("dateFormat", event.target.value)}
            className={`mt-1.5 ${ONBOARDING_SELECT_CLASS}`}
          >
            {DATE_FORMAT_OPTIONS.map((format) => (
              <option key={format.value} value={format.value}>
                {format.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className={ONBOARDING_HINT_CLASS}>
        These defaults are used across every team member&apos;s workspace. You
        can fine-tune language, localization, and fiscal settings later in
        Organization settings.
      </p>
    </div>
  );
}
