import type {
  BillingInterval,
  BillingPaymentStatus,
  BillingProvider,
  BillingSubscriptionStatus,
  MemberRole,
  MemberStatus,
  TenantPlan,
  TenantStatus,
} from '../generated/prisma/client.js';

export type DiagnosticSeverity = 'error' | 'warning';

export type RepairActionKey =
  | 'repair_system_roles'
  | 'sync_plan_subscription'
  | 'expire_stale_invitations'
  | 'expire_stale_payments'
  | 'clear_orphaned_owners'
  | 'complete_member_onboarding';

export interface TenantDiagnosticIssueDto {
  code:
    | 'missing_system_roles'
    | 'no_active_owner'
    | 'members_missing_role_link'
    | 'plan_subscription_mismatch'
    | 'stuck_onboarding_users'
    | 'orphaned_record_owners'
    | 'expired_pending_invitations'
    | 'stale_bank_payments';
  severity: DiagnosticSeverity;
  count: number;
  repairAction: RepairActionKey | null;
  details: string;
}

export interface PlatformOverviewSummaryDto {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  paidTenants: number;
  totalUsers: number;
  pendingBankPayments: number;
}

export interface PlatformTenantListItemDto {
  id: string;
  name: string;
  slug: string;
  plan: TenantPlan;
  status: TenantStatus;
  defaultLocale: string;
  timezone: string;
  defaultCurrency: string;
  createdAt: Date;
  updatedAt: Date;
  memberCount: number;
  activeMemberCount: number;
  pendingPaymentCount: number;
  subscriptionStatus: BillingSubscriptionStatus | null;
  subscriptionPeriodEnd: Date | null;
}

export interface PlatformTenantMemberDto {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  status: MemberStatus;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  jobTitle: string | null;
  department: string | null;
  onboardingCompletedAt: Date | null;
  activeSessions: number;
  joinedAt: Date;
}

export interface PlatformTenantInvitationDto {
  id: string;
  email: string;
  role: MemberRole;
  status: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface PlatformTenantRoleDto {
  id: string;
  name: string;
  slug: string;
  isSystem: boolean;
  baseRole: MemberRole;
  permissionsCount: number;
}

export interface PlatformTenantPaymentDto {
  id: string;
  reference: string;
  provider: BillingProvider;
  status: BillingPaymentStatus;
  plan: TenantPlan;
  interval: BillingInterval;
  amount: number;
  currency: string;
  description: string | null;
  paidAt: Date | null;
  periodEnd: Date | null;
  createdAt: Date;
}

export interface PlatformTenantAuditDto {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetLabel: string | null;
  actorName: string | null;
  actorEmail: string | null;
  metadata: unknown;
  createdAt: Date;
}

export interface PlatformTenantDetailDto {
  tenant: {
    id: string;
    name: string;
    slug: string;
    plan: TenantPlan;
    status: TenantStatus;
    defaultLocale: string;
    timezone: string;
    defaultCurrency: string;
    website: string | null;
    phone: string | null;
    industry: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  subscription: {
    id: string;
    plan: TenantPlan;
    status: BillingSubscriptionStatus;
    provider: BillingProvider | null;
    interval: BillingInterval | null;
    currentPeriodStart: Date | null;
    currentPeriodEnd: Date | null;
    cancelAtPeriodEnd: boolean;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
  } | null;
  counts?: {
    leads: number;
    contacts: number;
    accounts: number;
    deals: number;
    activities: number;
    campaigns: number;
    notes: number;
    documents: number;
    dashboards: number;
    storageBytes: number;
  };
  diagnostics?: TenantDiagnosticIssueDto[];
  roles?: PlatformTenantRoleDto[];
  members?: PlatformTenantMemberDto[];
  invitations?: PlatformTenantInvitationDto[];
  payments: PlatformTenantPaymentDto[];
  auditLogs?: PlatformTenantAuditDto[];
}

export interface PlatformUserListItemDto {
  id: string;
  name: string;
  email: string;
  preferredLocale: string | null;
  onboardingCompletedAt: Date | null;
  hasPassword: boolean;
  activeSessions: number;
  createdAt: Date;
  memberships: {
    memberId: string;
    tenantId: string;
    tenantName: string;
    tenantSlug: string;
    tenantStatus: TenantStatus;
    role: MemberRole;
    status: MemberStatus;
  }[];
}

export interface UpdatePlatformTenantDto {
  name?: string;
  slug?: string;
  status?: TenantStatus;
  defaultLocale?: string;
  timezone?: string;
  defaultCurrency?: string;
  reason?: string;
}

export interface OverrideTenantPlanDto {
  plan?: TenantPlan;
  interval?: BillingInterval | null;
  status?: BillingSubscriptionStatus;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  reason?: string;
}

export interface ResolveTenantPaymentDto {
  status?: 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
  reason?: string;
}

export interface AddPlatformTenantMemberDto {
  email?: string;
  name?: string;
  role?: MemberRole;
  organizationRoleId?: string | null;
  password?: string;
  markOnboarded?: boolean;
  jobTitle?: string | null;
  department?: string | null;
  reason?: string;
}

export interface UpdatePlatformTenantMemberDto {
  role?: MemberRole;
  status?: MemberStatus;
  organizationRoleId?: string | null;
  markOnboarded?: boolean;
  reason?: string;
}

export interface RunTenantRepairsDto {
  actions?: RepairActionKey[];
  reassignOrphanedToUserId?: string | null;
  reason?: string;
}

export interface TenantRepairResultDto {
  tenantId: string;
  repaired: {
    action: RepairActionKey;
    fixedCount: number;
    summary: string;
  }[];
  diagnosticsAfter: TenantDiagnosticIssueDto[];
}

export interface ResetPlatformUserPasswordDto {
  newPassword?: string;
  revokeSessions?: boolean;
  reason?: string;
}
