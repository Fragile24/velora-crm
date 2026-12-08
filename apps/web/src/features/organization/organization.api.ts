import { apiFetch } from "@/lib/api-client";
import type { TenantWorkspace } from "@/lib/tenant-context";
import type {
  AcceptInvitationResult,
  AuditLogListResponse,
  CreateMemberAccountInput,
  CreatedMemberAccount,
  MemberRole,
  MemberStatus,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRole,
  OrganizationSettings,
  PublicInvitationPreview,
  RolesResponse,
  TenantPlan,
} from "./organization.types";

export function fetchOrganizationSettings(tenantSlug: string) {
  return apiFetch<OrganizationSettings>("/api/organization/settings", {
    tenantSlug,
  });
}

export function updateOrganizationSettings(
  tenantSlug: string,
  payload: Partial<{
    name: string;
    plan: TenantPlan;
    defaultLocale: string;
    timezone: string;
    defaultCurrency: string;
    dateFormat: string;
    timeFormat: string;
    weekStartsOn: number;
    fiscalYearStartMonth: number;
    website: string | null;
    phone: string | null;
    industry: string | null;
    description: string | null;
  }>,
) {
  return apiFetch<OrganizationSettings>("/api/organization/settings", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function createOrganizationWorkspace(
  tenantSlug: string,
  payload: {
    name: string;
    slug: string;
    plan?: TenantPlan;
    ownerEmail?: string;
    ownerName?: string;
    defaultLocale?: string;
    timezone?: string;
    defaultCurrency?: string;
    industry?: string;
    website?: string;
  },
) {
  return apiFetch<TenantWorkspace>("/api/tenants", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function fetchOrganizationMembers(
  tenantSlug: string,
  params?: { search?: string; status?: string; role?: string },
) {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  if (params?.status && params.status !== "ALL") sp.set("status", params.status);
  if (params?.role && params.role !== "ALL") sp.set("role", params.role);
  const qs = sp.toString();
  return apiFetch<OrganizationMember[]>(
    `/api/organization/members${qs ? `?${qs}` : ""}`,
    { tenantSlug },
  );
}

export function createOrganizationMemberAccount(
  tenantSlug: string,
  payload: CreateMemberAccountInput,
) {
  return apiFetch<CreatedMemberAccount>("/api/organization/members", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function updateOrganizationMember(
  tenantSlug: string,
  memberId: string,
  payload: {
    role?: MemberRole;
    organizationRoleId?: string | null;
    status?: MemberStatus;
    jobTitle?: string | null;
    department?: string | null;
  },
) {
  return apiFetch<OrganizationMember>(`/api/organization/members/${memberId}`, {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function removeOrganizationMember(tenantSlug: string, memberId: string) {
  return apiFetch<{ removedMemberId: string }>(
    `/api/organization/members/${memberId}`,
    { method: "DELETE", tenantSlug },
  );
}

export function transferOrganizationOwnership(
  tenantSlug: string,
  targetMemberId: string,
) {
  return apiFetch<OrganizationMember>(
    "/api/organization/members/transfer-ownership",
    {
      method: "POST",
      tenantSlug,
      body: { targetMemberId },
    },
  );
}

export function fetchOrganizationInvitations(
  tenantSlug: string,
  params?: { status?: string; search?: string },
) {
  const sp = new URLSearchParams();
  if (params?.status && params.status !== "ALL") sp.set("status", params.status);
  if (params?.search) sp.set("search", params.search);
  const qs = sp.toString();
  return apiFetch<OrganizationInvitation[]>(
    `/api/organization/invitations${qs ? `?${qs}` : ""}`,
    { tenantSlug },
  );
}

export function createOrganizationInvitation(
  tenantSlug: string,
  payload: {
    email: string;
    role?: MemberRole;
    organizationRoleId?: string | null;
    message?: string | null;
    expiresInDays?: number;
  },
) {
  return apiFetch<OrganizationInvitation>("/api/organization/invitations", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function bulkCreateOrganizationInvitations(
  tenantSlug: string,
  payload: {
    emails: string[];
    role?: MemberRole;
    organizationRoleId?: string | null;
    message?: string | null;
    expiresInDays?: number;
  },
) {
  return apiFetch<{
    created: OrganizationInvitation[];
    skipped: { email: string; reason: string }[];
  }>("/api/organization/invitations/bulk", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function resendOrganizationInvitation(
  tenantSlug: string,
  invitationId: string,
) {
  return apiFetch<OrganizationInvitation>(
    `/api/organization/invitations/${invitationId}/resend`,
    { method: "POST", tenantSlug },
  );
}

export function revokeOrganizationInvitation(
  tenantSlug: string,
  invitationId: string,
) {
  return apiFetch<OrganizationInvitation>(
    `/api/organization/invitations/${invitationId}/revoke`,
    { method: "POST", tenantSlug },
  );
}

export function fetchPublicInvitation(token: string) {
  return apiFetch<PublicInvitationPreview>(`/api/invitations/${token}`, {
    skipTenantHeader: true,
    skipAuthRedirect: true,
  });
}

export function acceptPublicInvitation(
  token: string,
  payload: {
    name?: string;
    password?: string;
    preferredLocale?: string | null;
  },
) {
  return apiFetch<AcceptInvitationResult>(`/api/invitations/${token}/accept`, {
    method: "POST",
    skipTenantHeader: true,
    skipAuthRedirect: true,
    body: payload,
  });
}

export function fetchOrganizationRoles(tenantSlug: string) {
  return apiFetch<RolesResponse>("/api/organization/roles", { tenantSlug });
}

export function createOrganizationRole(
  tenantSlug: string,
  payload: {
    name: string;
    description?: string | null;
    baseRole?: Exclude<MemberRole, "OWNER">;
    permissions: string[];
  },
) {
  return apiFetch<OrganizationRole>("/api/organization/roles", {
    method: "POST",
    tenantSlug,
    body: payload,
  });
}

export function updateOrganizationRole(
  tenantSlug: string,
  roleId: string,
  payload: {
    name?: string;
    description?: string | null;
    permissions?: string[];
  },
) {
  return apiFetch<OrganizationRole>(`/api/organization/roles/${roleId}`, {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function deleteOrganizationRole(tenantSlug: string, roleId: string) {
  return apiFetch<{ deletedId: string }>(`/api/organization/roles/${roleId}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function fetchOrganizationAuditLogs(
  tenantSlug: string,
  params?: { action?: string; limit?: number },
) {
  const sp = new URLSearchParams();
  if (params?.action && params.action !== "ALL") sp.set("action", params.action);
  if (params?.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  return apiFetch<AuditLogListResponse>(
    `/api/organization/audit-logs${qs ? `?${qs}` : ""}`,
    { tenantSlug },
  );
}
