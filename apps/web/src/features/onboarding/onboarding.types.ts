export type OnboardingStepKey =
  | "profile"
  | "workspace"
  | "team"
  | "finish";

export interface OnboardingStepDefinition {
  key: OnboardingStepKey;
  label: string;
  title: string;
  description: string;
}

export interface OnboardingProfileValues {
  name: string;
  avatarUrl: string;
  jobTitle: string;
  department: string;
  preferredLocale: string;
}

export interface OnboardingWorkspaceValues {
  name: string;
  website: string;
  industry: string;
  timezone: string;
  defaultCurrency: string;
  dateFormat: string;
}

export interface OnboardingTeamValues {
  emails: string;
  roleId: string;
}
