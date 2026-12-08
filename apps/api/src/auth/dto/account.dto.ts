import type { MemberRole } from '../../generated/prisma/client.js';
import type { AuthSessionDto, AuthWorkspaceDto } from './auth.dto.js';

export interface UpdateAccountDto {
  name?: string;
  avatarUrl?: string | null;
  jobTitle?: string | null;
  department?: string | null;
  preferredLocale?: string | null;
}

export interface AccountSessionDto extends AuthSessionDto {
  current: boolean;
}

export interface AccountProfileDto {
  userId: string;
  memberId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  jobTitle: string | null;
  department: string | null;
  role: MemberRole;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  joinedAt: Date;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  session: AccountSessionDto | null;
  workspaces: AuthWorkspaceDto[];
}
