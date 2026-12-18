import type {
  MemberRole,
  TenantPlan,
  TenantStatus,
} from '../../generated/prisma/client.js';

export interface SignInDto {
  email?: string;
  password?: string;
  tenantSlug?: string;
}

export interface SignUpDto {
  name?: string;
  email?: string;
  password?: string;
  workspaceName?: string;
  locale?: string;
  timezone?: string;
}

export interface ChangePasswordDto {
  currentPassword?: string;
  newPassword?: string;
}

export interface AuthRequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
  deviceLabel: string | null;
}

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  onboardingCompletedAt: Date | null;
  isPlatformAdmin?: boolean;
  isBillingReviewer?: boolean;
}

export interface AuthWorkspaceDto {
  id: string;
  name: string;
  slug: string;
  plan: TenantPlan;
  status: TenantStatus;
  role: MemberRole;
  roleName: string;
  organizationRoleId: string | null;
  defaultLocale: string;
  timezone: string;
  defaultCurrency: string;
  dateFormat: string;
  timeFormat: string;
  weekStartsOn: number;
  fiscalYearStartMonth: number;
}

export interface AuthSessionDto {
  id: string;
  deviceLabel: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  lastSeenAt: Date;
  createdAt: Date;
  expiresAt: Date;
}

export interface SignInResponseDto {
  user: AuthUserDto;
  tenantSlug: string;
  workspaces: AuthWorkspaceDto[];
  session: AuthSessionDto;
  replacedExistingSession: boolean;
}

export interface AuthSessionResponseDto {
  user: AuthUserDto;
  session: AuthSessionDto;
  workspaces: AuthWorkspaceDto[];
}
