import type { AuthWorkspace } from "@/features/auth/auth.types";

export interface AccountSession {
  id: string;
  deviceLabel: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  lastSeenAt: string;
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface AccountProfile {
  userId: string;
  memberId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  preferredLocale: string | null;
  jobTitle: string | null;
  department: string | null;
  role: string;
  roleName: string;
  roleSlug: string;
  isSystemRole: boolean;
  joinedAt: string;
  workspace: {
    id: string;
    name: string;
    slug: string;
  };
  session: AccountSession | null;
  workspaces: AuthWorkspace[];
}
