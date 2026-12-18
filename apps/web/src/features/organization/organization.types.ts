export type TenantPlan = "FREE" | "PRO" | "ENTERPRISE";
export type MemberRole = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
export type MemberStatus = "ACTIVE" | "SUSPENDED";
export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface OrganizationSettings {
  id: string;
  name: string;
  slug: string;
  plan: TenantPlan;
  status: string;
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
  stats: {
    activeMembers: number;
    suspendedMembers: number;
    pendingInvitations: number;
    customRoles: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  status: MemberStatus;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  jobTitle: string | null;
  department: string | null;
  preferredLocale: string | null;
  joinedAt: string;
  updatedAt: string;
}

export interface CreateMemberAccountInput {
  name: string;
  email: string;
  password: string;
  role?: MemberRole;
  organizationRoleId?: string | null;
  jobTitle?: string | null;
  department?: string | null;
}

export interface CreatedMemberAccount extends OrganizationMember {
  accountCreated: boolean;
}

export interface OrganizationInvitation {
  id: string;
  email: string;
  role: MemberRole;
  organizationRoleId: string | null;
  roleName: string;
  token: string;
  status: InvitationStatus;
  effectiveStatus: InvitationStatus;
  message: string | null;
  invitedBy: { id: string; name: string; email: string } | null;
  acceptedBy: { id: string; name: string; email: string } | null;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  emailSent?: boolean;
  emailError?: string | null;
}

export interface PublicInvitationPreview {
  id: string;
  email: string;
  role: MemberRole;
  roleName: string;
  status: InvitationStatus;
  effectiveStatus: InvitationStatus;
  message: string | null;
  expiresAt: string;
  organization: {
    id: string;
    name: string;
    slug: string;
    defaultLocale: string;
  };
  invitedBy: { name: string; email: string } | null;
  existingUserName: string | null;
  existingUserHasPassword: boolean;
  requiresSignIn?: boolean;
  signedInMatchesEmail?: boolean;
}

export interface AcceptInvitationResult {
  tenantSlug: string;
  tenantName: string;
  memberId: string;
  userId: string;
  email: string;
  name: string;
  role: MemberRole;
  roleName: string;
}

export interface PermissionItem {
  key: string;
  action: string;
  label: string;
}

export interface PermissionGroup {
  key: string;
  category: "crm" | "organization";
  label: string;
  permissions: PermissionItem[];
}

export interface OrganizationRole {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  baseRole: MemberRole;
  permissions: string[];
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RolesResponse {
  roles: OrganizationRole[];
  catalog: PermissionGroup[];
}

export interface AuditLogEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetLabel: string | null;
  metadata: Record<string, unknown> | null;
  actor: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface AuditLogListResponse {
  items: AuditLogEntry[];
  total: number;
}
