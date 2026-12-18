import type {
  InvitationStatus,
  MemberRole,
} from '../../generated/prisma/client.js';

export interface CreateInvitationDto {
  email: string;
  role?: MemberRole;
  organizationRoleId?: string | null;
  message?: string | null;
  expiresInDays?: number;
}

export interface BulkCreateInvitationsDto {
  emails: string[];
  role?: MemberRole;
  organizationRoleId?: string | null;
  message?: string | null;
  expiresInDays?: number;
}

export interface AcceptInvitationDto {
  name?: string;
  password?: string;
  preferredLocale?: string | null;
}

export interface OrganizationInvitationResponseDto {
  id: string;
  email: string;
  role: MemberRole;
  organizationRoleId: string | null;
  roleName: string;
  token: string;
  status: InvitationStatus;
  effectiveStatus: InvitationStatus;
  message: string | null;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  } | null;
  acceptedBy: {
    id: string;
    name: string;
    email: string;
  } | null;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  emailSent?: boolean;
  emailError?: string | null;
}

export interface PublicInvitationPreviewDto {
  id: string;
  email: string;
  role: MemberRole;
  roleName: string;
  status: InvitationStatus;
  effectiveStatus: InvitationStatus;
  message: string | null;
  expiresAt: Date;
  organization: {
    id: string;
    name: string;
    slug: string;
    defaultLocale: string;
  };
  invitedBy: {
    name: string;
    email: string;
  } | null;
  existingUserName: string | null;
  existingUserHasPassword: boolean;
  requiresSignIn: boolean;
  signedInMatchesEmail: boolean;
}

export interface AcceptInvitationResultDto {
  tenantSlug: string;
  tenantName: string;
  memberId: string;
  userId: string;
  email: string;
  name: string;
  role: MemberRole;
  roleName: string;
}

export interface BulkCreateInvitationsResultDto {
  created: OrganizationInvitationResponseDto[];
  skipped: {
    email: string;
    reason: string;
  }[];
}
