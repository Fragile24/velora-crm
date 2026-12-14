export type TenantPlanCode = "FREE" | "PRO" | "ENTERPRISE";
export type TenantStatusCode = "ACTIVE" | "SUSPENDED";
export type MemberRoleCode = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
export type MemberStatusCode = "ACTIVE" | "SUSPENDED";
export type BillingIntervalCode = "MONTHLY" | "YEARLY";
export type BillingSubStatusCode = "ACTIVE" | "PAST_DUE" | "CANCELED";
export type BillingPaymentStatusCode =
  | "PENDING"
  | "AWAITING_REVIEW"
  | "PAID"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED";

export type RepairActionKey =
  | "repair_system_roles"
  | "sync_plan_subscription"
  | "expire_stale_invitations"
  | "expire_stale_payments"
  | "clear_orphaned_owners"
  | "complete_member_onboarding";

export interface TenantDiagnosticIssue {
  code:
    | "missing_system_roles"
    | "no_active_owner"
    | "members_missing_role_link"
    | "plan_subscription_mismatch"
    | "stuck_onboarding_users"
    | "orphaned_record_owners"
    | "expired_pending_invitations"
    | "stale_bank_payments";
  severity: "error" | "warning";
  count: number;
  repairAction: RepairActionKey | null;
  details: string;
}

export interface PlatformOverviewSummary {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  paidTenants: number;
  totalUsers: number;
  pendingBankPayments: number;
}

export interface PlatformTenantListItem {
  id: string;
  name: string;
  slug: string;
  plan: TenantPlanCode;
  status: TenantStatusCode;
  defaultLocale: string;
  timezone: string;
  defaultCurrency: string;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
  activeMemberCount: number;
  pendingPaymentCount: number;
  subscriptionStatus: BillingSubStatusCode | null;
  subscriptionPeriodEnd: string | null;
}

export interface PlatformTenantMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: MemberRoleCode;
  status: MemberStatusCode;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  jobTitle: string | null;
  department: string | null;
  onboardingCompletedAt: string | null;
  activeSessions: number;
  joinedAt: string;
}

export interface PlatformTenantInvitation {
  id: string;
  email: string;
  role: MemberRoleCode;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export interface PlatformTenantRole {
  id: string;
  name: string;
  slug: string;
  isSystem: boolean;
  baseRole: MemberRoleCode;
  permissionsCount: number;
}

export interface PlatformTenantPayment {
  id: string;
  reference: string;
  provider: "STRIPE" | "MOMO" | "BANK";
  status: BillingPaymentStatusCode;
  plan: TenantPlanCode;
  interval: BillingIntervalCode;
  amount: number;
  currency: string;
  description: string | null;
  paidAt: string | null;
  periodEnd: string | null;
  createdAt: string;
}

export interface PlatformTenantAudit {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetLabel: string | null;
  actorName: string | null;
  actorEmail: string | null;
  metadata: unknown;
  createdAt: string;
}

export interface PlatformTenantDetail {
  tenant: {
    id: string;
    name: string;
    slug: string;
    plan: TenantPlanCode;
    status: TenantStatusCode;
    defaultLocale: string;
    timezone: string;
    defaultCurrency: string;
    website: string | null;
    phone: string | null;
    industry: string | null;
    createdAt: string;
    updatedAt: string;
  };
  subscription: {
    id: string;
    plan: TenantPlanCode;
    status: BillingSubStatusCode;
    provider: "STRIPE" | "MOMO" | "BANK" | null;
    interval: BillingIntervalCode | null;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
  } | null;
  counts: {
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
  diagnostics: TenantDiagnosticIssue[];
  roles: PlatformTenantRole[];
  members: PlatformTenantMember[];
  invitations: PlatformTenantInvitation[];
  payments: PlatformTenantPayment[];
  auditLogs: PlatformTenantAudit[];
}

export interface PlatformUserListItem {
  id: string;
  name: string;
  email: string;
  preferredLocale: string | null;
  onboardingCompletedAt: string | null;
  hasPassword: boolean;
  activeSessions: number;
  createdAt: string;
  memberships: {
    memberId: string;
    tenantId: string;
    tenantName: string;
    tenantSlug: string;
    tenantStatus: TenantStatusCode;
    role: MemberRoleCode;
    status: MemberStatusCode;
  }[];
}

export interface TenantRepairResult {
  tenantId: string;
  repaired: {
    action: RepairActionKey;
    fixedCount: number;
    summary: string;
  }[];
  diagnosticsAfter: TenantDiagnosticIssue[];
}

export interface PublicSiteReleaseStatus {
  isReleased: boolean;
  titleEn: string;
  titleVi: string;
  messageEn: string;
  messageVi: string;
  launchDate: string | null;
  updatedAt: string | null;
}

export interface AdminSiteReleaseStatus extends PublicSiteReleaseStatus {
  updatedByEmail: string | null;
  persisted: boolean;
}
