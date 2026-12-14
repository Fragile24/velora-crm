import { apiFetch } from "@/lib/api-client";
import type {
  AdminSiteReleaseStatus,
  BillingIntervalCode,
  BillingSubStatusCode,
  MemberRoleCode,
  MemberStatusCode,
  PlatformOverviewSummary,
  PlatformTenantDetail,
  PlatformTenantListItem,
  PlatformUserListItem,
  PublicSiteReleaseStatus,
  RepairActionKey,
  TenantPlanCode,
  TenantRepairResult,
  TenantStatusCode,
} from "./platform-admin.types";

export function fetchPublicReleaseStatus() {
  return apiFetch<PublicSiteReleaseStatus>("/api/platform-status", {
    skipTenantHeader: true,
    skipAuthRedirect: true,
    bypassCache: true,
  });
}

export function fetchAdminReleaseStatus() {
  return apiFetch<AdminSiteReleaseStatus>("/api/platform-admin/release", {
    skipTenantHeader: true,
    bypassCache: true,
  });
}

export function updateAdminReleaseStatus(payload: {
  isReleased?: boolean;
  titleEn?: string;
  titleVi?: string;
  messageEn?: string;
  messageVi?: string;
  launchDate?: string | null;
}) {
  return apiFetch<AdminSiteReleaseStatus>("/api/platform-admin/release", {
    method: "PATCH",
    body: payload,
    skipTenantHeader: true,
  });
}

export function fetchPlatformTenants(params: {
  search?: string;
  plan?: string;
  status?: string;
}) {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.plan) qs.set("plan", params.plan);
  if (params.status) qs.set("status", params.status);
  const query = qs.toString();
  return apiFetch<{
    summary: PlatformOverviewSummary;
    tenants: PlatformTenantListItem[];
  }>(`/api/platform-admin/tenants${query ? `?${query}` : ""}`, {
    skipTenantHeader: true,
    bypassCache: true,
  });
}

export function fetchPlatformTenantDetail(tenantId: string) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}`,
    { skipTenantHeader: true, bypassCache: true },
  );
}

export function updatePlatformTenant(
  tenantId: string,
  payload: {
    name?: string;
    slug?: string;
    status?: TenantStatusCode;
    defaultLocale?: string;
    timezone?: string;
    defaultCurrency?: string;
    reason?: string;
  },
) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}`,
    {
      method: "PATCH",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function overridePlatformTenantPlan(
  tenantId: string,
  payload: {
    plan: TenantPlanCode;
    interval?: BillingIntervalCode | null;
    status?: BillingSubStatusCode;
    currentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
    reason?: string;
  },
) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/plan`,
    {
      method: "PATCH",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function resolvePlatformTenantPayment(
  tenantId: string,
  paymentId: string,
  payload: {
    status: "PAID" | "FAILED" | "CANCELLED" | "EXPIRED";
    reason?: string;
  },
) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/payments/${encodeURIComponent(paymentId)}/resolve`,
    {
      method: "POST",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function addPlatformTenantMember(
  tenantId: string,
  payload: {
    email: string;
    name?: string;
    role: MemberRoleCode;
    organizationRoleId?: string | null;
    password?: string;
    markOnboarded?: boolean;
    jobTitle?: string | null;
    department?: string | null;
    reason?: string;
  },
) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/members`,
    {
      method: "POST",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function updatePlatformTenantMember(
  tenantId: string,
  memberId: string,
  payload: {
    role?: MemberRoleCode;
    status?: MemberStatusCode;
    organizationRoleId?: string | null;
    markOnboarded?: boolean;
    reason?: string;
  },
) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/members/${encodeURIComponent(memberId)}`,
    {
      method: "PATCH",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function removePlatformTenantMember(tenantId: string, memberId: string) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/members/${encodeURIComponent(memberId)}`,
    {
      method: "DELETE",
      skipTenantHeader: true,
    },
  );
}

export function revokePlatformTenantInvitation(
  tenantId: string,
  invitationId: string,
) {
  return apiFetch<PlatformTenantDetail>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/invitations/${encodeURIComponent(invitationId)}`,
    {
      method: "DELETE",
      skipTenantHeader: true,
    },
  );
}

export function runPlatformTenantRepairs(
  tenantId: string,
  payload: {
    actions?: RepairActionKey[];
    reassignOrphanedToUserId?: string | null;
    reason?: string;
  },
) {
  return apiFetch<TenantRepairResult>(
    `/api/platform-admin/tenants/${encodeURIComponent(tenantId)}/repair`,
    {
      method: "POST",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function fetchPlatformUsers(search?: string) {
  const qs = new URLSearchParams();
  if (search?.trim()) qs.set("search", search.trim());
  const query = qs.toString();
  return apiFetch<PlatformUserListItem[]>(
    `/api/platform-admin/users${query ? `?${query}` : ""}`,
    { skipTenantHeader: true, bypassCache: true },
  );
}

export function resetPlatformUserPassword(
  userId: string,
  payload: { newPassword: string; revokeSessions?: boolean; reason?: string },
) {
  return apiFetch<{ updated: boolean; sessionsRevoked: number }>(
    `/api/platform-admin/users/${encodeURIComponent(userId)}/reset-password`,
    {
      method: "POST",
      body: payload,
      skipTenantHeader: true,
    },
  );
}

export function revokePlatformUserSessions(userId: string) {
  return apiFetch<{ sessionsRevoked: number }>(
    `/api/platform-admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
    {
      method: "POST",
      skipTenantHeader: true,
    },
  );
}

export function completePlatformUserOnboarding(userId: string) {
  return apiFetch<{ completed: boolean }>(
    `/api/platform-admin/users/${encodeURIComponent(userId)}/complete-onboarding`,
    {
      method: "POST",
      skipTenantHeader: true,
    },
  );
}
