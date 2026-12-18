export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  onboardingCompletedAt: string | null;
  isPlatformAdmin?: boolean;
  isBillingReviewer?: boolean;
}

export interface AuthWorkspace {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  role: string;
  roleName: string;
  organizationRoleId: string | null;
  defaultLocale?: string;
  timezone?: string;
  defaultCurrency?: string;
  dateFormat?: string;
  timeFormat?: string;
  weekStartsOn?: number;
  fiscalYearStartMonth?: number;
}

export interface AuthSessionInfo {
  id: string;
  deviceLabel: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  lastSeenAt: string;
  createdAt: string;
  expiresAt: string;
}

export interface AuthSessionResponse {
  user: AuthUser;
  session: AuthSessionInfo;
  workspaces: AuthWorkspace[];
}

export interface SignInResponse extends AuthSessionResponse {
  tenantSlug: string;
  replacedExistingSession: boolean;
}

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  workspaceName: string;
  locale?: string;
  timezone?: string;
}

export type OAuthProvider = "google" | "microsoft";

export interface OAuthProviderAvailability {
  google: boolean;
  microsoft: boolean;
}
