"use client";

import type { OrganizationRole } from "@/features/organization/organization.types";
import {
  ONBOARDING_HINT_CLASS,
  ONBOARDING_LABEL_CLASS,
  ONBOARDING_SELECT_CLASS,
  ONBOARDING_TEXTAREA_CLASS,
} from "../onboarding-form-styles";
import type { OnboardingTeamValues } from "../onboarding.types";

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
  const emailCount = values.emails
    .split(/[\n,;]+/)
    .map((email) => email.trim())
    .filter(Boolean).length;

  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="onboarding-invite-emails"
          className={ONBOARDING_LABEL_CLASS}
        >
          Teammate emails
        </label>
        <textarea
          id="onboarding-invite-emails"
          name="inviteEmails"
          value={values.emails}
          onChange={(event) => onChange("emails", event.target.value)}
          rows={5}
          placeholder={"elena@company.com\njordan@company.com"}
          aria-describedby="onboarding-invite-hint"
          className={`mt-1.5 ${ONBOARDING_TEXTAREA_CLASS}`}
        />
        <p id="onboarding-invite-hint" className={`mt-1.5 ${ONBOARDING_HINT_CLASS}`}>
          One email per line, or separate with commas. Everyone receives a
          secure invitation link. {emailCount > 0 ? `${emailCount} ready to invite.` : "You can skip this and invite people later."}
        </p>
      </div>

      {roles.length > 0 ? (
        <div>
          <label
            htmlFor="onboarding-invite-role"
            className={ONBOARDING_LABEL_CLASS}
          >
            Role for invited teammates
          </label>
          <select
            id="onboarding-invite-role"
            name="roleId"
            value={values.roleId}
            onChange={(event) => onChange("roleId", event.target.value)}
            className={`mt-1.5 ${ONBOARDING_SELECT_CLASS}`}
          >
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.isSystem ? role.name : `${role.name} (Custom)`}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}
