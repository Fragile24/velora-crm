import type { MemberRole, MemberStatus } from '../../generated/prisma/client.js';
import type { Permission } from '../../rbac/permissions.constants.js';

export interface UpdateMemberDto {
  role?: MemberRole;
  organizationRoleId?: string | null;
  status?: MemberStatus;
  jobTitle?: string | null;
  department?: string | null;
}

export interface TransferOwnershipDto {
  targetMemberId: string;
}

export interface OrganizationMemberResponseDto {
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
  joinedAt: Date;
  updatedAt: Date;
}

export interface CurrentActorResponseDto {
  userId: string;
  memberId: string;
  name: string;
  email: string;
  preferredLocale: string | null;
  baseRole: MemberRole;
  status: MemberStatus;
  organizationRoleId: string | null;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  permissions: readonly Permission[];
}
