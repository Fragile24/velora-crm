export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  onboardingCompletedAt: string | null;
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

export type OAuthProvider = "google" | "microsoft";

export interface OAuthProviderAvailability {
  google: boolean;
  microsoft: boolean;
}
