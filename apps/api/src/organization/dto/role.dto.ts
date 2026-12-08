import type { MemberRole } from '../../generated/prisma/client.js';
import type { Permission } from '../../rbac/permissions.constants.js';

export interface CreateRoleDto {
  name: string;
  description?: string | null;
  baseRole?: Exclude<MemberRole, 'OWNER'>;
  permissions: string[];
}

export interface UpdateRoleDto {
  name?: string;
  description?: string | null;
  permissions?: string[];
}

export interface OrganizationRoleResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  baseRole: MemberRole;
  permissions: Permission[];
  memberCount: number;
  createdAt: Date;
  updatedAt: Date;
}
