"use client";

import { Input } from "@ui-sdk/react/input";
import { AvatarUploadField } from "@/components/crm/avatar-upload-field";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import {
  ONBOARDING_HINT_CLASS,
  ONBOARDING_INPUT_CLASS,
  ONBOARDING_LABEL_CLASS,
  ONBOARDING_SELECT_CLASS,
} from "../onboarding-form-styles";
import type { OnboardingProfileValues } from "../onboarding.types";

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
  return (
    <div className="space-y-5">
      <AvatarUploadField
        value={values.avatarUrl}
        name={values.name}
        onChange={(value) => onChange("avatarUrl", value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="onboarding-name" className={ONBOARDING_LABEL_CLASS}>
            Full name <span className="text-red-600">*</span>
          </label>
          <Input
            id="onboarding-name"
            name="name"
            value={values.name}
            onValueChange={(value) => onChange("name", value)}
            autoComplete="name"
            placeholder="Elena Vance"
            required
            className={`mt-1.5 ${ONBOARDING_INPUT_CLASS}`}
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-locale"
            className={ONBOARDING_LABEL_CLASS}
          >
            Interface language
          </label>
          <select
            id="onboarding-locale"
            name="preferredLocale"
            value={values.preferredLocale}
            onChange={(event) =>
              onChange("preferredLocale", event.target.value)
            }
            className={`mt-1.5 ${ONBOARDING_SELECT_CLASS}`}
          >
            <option value="">Use workspace default</option>
            {SUPPORTED_LOCALES.map((locale) => (
              <option key={locale.code} value={locale.code}>
                {locale.name} ({locale.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="onboarding-job-title"
            className={ONBOARDING_LABEL_CLASS}
          >
            Job title
          </label>
          <Input
            id="onboarding-job-title"
            name="jobTitle"
            value={values.jobTitle}
            onValueChange={(value) => onChange("jobTitle", value)}
            autoComplete="organization-title"
            placeholder="Account Executive"
            className={`mt-1.5 ${ONBOARDING_INPUT_CLASS}`}
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-department"
            className={ONBOARDING_LABEL_CLASS}
          >
            Department
          </label>
          <Input
            id="onboarding-department"
            name="department"
            value={values.department}
            onValueChange={(value) => onChange("department", value)}
            autoComplete="organization"
            placeholder="Sales"
            className={`mt-1.5 ${ONBOARDING_INPUT_CLASS}`}
          />
        </div>
      </div>

      <p className={ONBOARDING_HINT_CLASS}>
        Your name, photo, and role details appear beside notes, documents, and
        activity you add to records. You can change them later from Account
        settings.
      </p>
    </div>
  );
}
