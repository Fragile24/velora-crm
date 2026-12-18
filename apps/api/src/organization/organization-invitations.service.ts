import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { hashPasswordAsync, validatePassword } from '../auth/password.util.js';
import { getWebAppUrl } from '../auth/oauth.config.js';
import { MailService } from '../mail/mail.service.js';
import { SessionService } from '../auth/session.service.js';
import { readSessionToken } from '../auth/session.util.js';
import { isBillingReviewer } from '../billing/billing.config.js';
import { PlanEntitlementsService } from '../billing/plan-entitlements.service.js';
import type {
  InvitationStatus,
  MemberRole,
} from '../generated/prisma/client.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import {
  PlatformLaunchService,
  siteNotReleasedException,
} from '../platform-admin/platform-launch.service.js';
import {
  PERMISSIONS,
  ROLE_RANK,
  resolveEffectivePermissions,
} from '../rbac/permissions.constants.js';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import type {
  AcceptInvitationDto,
  AcceptInvitationResultDto,
  BulkCreateInvitationsDto,
  BulkCreateInvitationsResultDto,
  CreateInvitationDto,
  OrganizationInvitationResponseDto,
  PublicInvitationPreviewDto,
} from './dto/invitation.dto.js';
import {
  AUDIT_ACTIONS,
  DEFAULT_INVITE_EXPIRY_DAYS,
  MAX_BULK_INVITE_EMAILS,
  MAX_INVITE_EXPIRY_DAYS,
  MIN_INVITE_EXPIRY_DAYS,
  SUPPORTED_LOCALE_SET,
} from './organization.constants.js';
import { OrganizationRepository } from './organization.repository.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = new Set<MemberRole>(['OWNER', 'ADMIN', 'MEMBER', 'VIEWER']);
const VALID_STATUSES = new Set<InvitationStatus>([
  'PENDING',
  'ACCEPTED',
  'REVOKED',
  'EXPIRED',
]);

function computeEffectiveStatus(
  status: InvitationStatus,
  expiresAt: Date,
): InvitationStatus {
  if (status === 'PENDING' && expiresAt.getTime() <= Date.now()) {
    return 'EXPIRED';
  }
  return status;
}

@Injectable()
export class OrganizationInvitationsService {
  constructor(
    private readonly repository: OrganizationRepository,
    @Optional() private readonly entitlements?: PlanEntitlementsService,
    @Optional() private readonly sessionService?: SessionService,
    @Optional() private readonly launchService?: PlatformLaunchService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  async listInvitations(
    query: {
      status?: unknown;
      search?: unknown;
    },
    actor?: ActiveActor,
  ): Promise<OrganizationInvitationResponseDto[]> {
    const firstString = (value: unknown): string | undefined =>
      typeof value === 'string'
        ? value
        : Array.isArray(value) && typeof value[0] === 'string'
          ? value[0]
          : undefined;
    const statusValue = firstString(query.status);
    const searchValue = firstString(query.search);
    const requestedStatus =
      statusValue && VALID_STATUSES.has(statusValue as InvitationStatus)
        ? (statusValue as InvitationStatus)
        : undefined;

    const invitations = await this.repository.listInvitations({
      status: requestedStatus === 'EXPIRED' ? undefined : requestedStatus,
      search: searchValue?.trim() || undefined,
    });

    const mapped = invitations.map((inv) => this.toResponse(inv, actor));
    if (requestedStatus === 'EXPIRED') {
      return mapped.filter((inv) => inv.effectiveStatus === 'EXPIRED');
    }
    if (requestedStatus === 'PENDING') {
      return mapped.filter((inv) => inv.effectiveStatus === 'PENDING');
    }
    return mapped;
  }

  async createInvitation(
    rawInput: CreateInvitationDto,
    actor?: ActiveActor,
  ): Promise<OrganizationInvitationResponseDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as CreateInvitationDto);
    const email =
      typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (!email || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('A valid email address is required');
    }
    if (
      input.message !== undefined &&
      input.message !== null &&
      typeof input.message !== 'string'
    ) {
      throw new BadRequestException('Invitation message must be a string');
    }
    if (isPlatformAdmin(email) || isBillingReviewer(email)) {
      throw new ForbiddenException(
        'Platform administrator and billing reviewer accounts must be provisioned by an operator',
      );
    }

    const existingMember = await this.repository.findMemberByEmail(email);
    if (existingMember) {
      throw new ConflictException(
        `"${email}" is already a member of this organization`,
      );
    }

    const existingInvite =
      await this.repository.findActivePendingInvitationByEmail(email);
    if (existingInvite) {
      throw new ConflictException(
        `An active invitation has already been sent to "${email}". Resend or revoke it first.`,
      );
    }

    const resolvedRole = await this.resolveTargetRole(
      input.role,
      input.organizationRoleId,
      actor,
    );

    const expiresInDays = this.parseExpiryDays(input.expiresInDays);
    const expiresAt = new Date(
      Date.now() + expiresInDays * 24 * 60 * 60 * 1000,
    );
    const token = randomBytes(32).toString('hex');

    const persistInvitation = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      const activeInvite =
        await this.repository.findActivePendingInvitationByEmail(email);
      if (activeInvite) {
        throw new ConflictException(
          `An active invitation has already been sent to "${email}". Resend or revoke it first.`,
        );
      }
      if (tx) {
        await this.entitlements?.assertMemberCapacity(1, undefined, tx);
      } else {
        await this.entitlements?.assertMemberCapacity(1);
      }

      const payload = {
        email,
        role: resolvedRole.role,
        organizationRoleId: resolvedRole.organizationRoleId,
        token,
        message: input.message?.trim() || null,
        invitedById: actor?.userId ?? null,
        expiresAt,
      };
      const audit = {
        actorId: actor?.userId ?? null,
        action: AUDIT_ACTIONS.INVITATION_CREATED,
        targetType: 'INVITATION' as const,
        metadata: {
          role: resolvedRole.roleName,
          expiresInDays,
        },
      };
      return tx
        ? this.repository.createInvitation(payload, audit, tx, tenantId)
        : this.repository.createInvitation(payload, audit);
    };

    const created =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('members', persistInvitation)
        : await persistInvitation();

    const delivery = await this.sendInvitationEmailSafe({
      to: created.email,
      roleName: resolvedRole.roleName,
      invitedByName: actor?.name ?? null,
      inviteUrl: `${getWebAppUrl()}/invite/${created.token}`,
      message: created.message,
      expiresAt: created.expiresAt,
    });

    return {
      ...this.toResponse(created, actor),
      emailSent: delivery.sent,
      emailError: delivery.error,
    };
  }

  private async sendInvitationEmailSafe(input: {
    to: string;
    roleName: string;
    invitedByName: string | null;
    inviteUrl: string;
    message: string | null;
    expiresAt: Date;
  }): Promise<{ sent: boolean; error: string | null }> {
    if (!this.mailService) return { sent: false, error: null };
    try {
      if (
        typeof this.mailService.isConfigured === 'function' &&
        !this.mailService.isConfigured()
      ) {
        return { sent: false, error: 'Email delivery is not configured.' };
      }
      await this.mailService.sendInvitation(input);
      return { sent: true, error: null };
    } catch (error) {
      return {
        sent: false,
        error:
          error instanceof Error
            ? error.message
            : 'The invitation email could not be sent.',
      };
    }
  }

  async bulkCreateInvitations(
    rawInput: BulkCreateInvitationsDto,
    actor?: ActiveActor,
  ): Promise<BulkCreateInvitationsResultDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as BulkCreateInvitationsDto);
    if (!Array.isArray(input.emails) || input.emails.length === 0) {
      throw new BadRequestException('Provide at least one email address');
    }
    if (input.emails.some((item) => typeof item !== 'string')) {
      throw new BadRequestException('All email addresses must be strings');
    }

    const uniqueEmails = Array.from(
      new Set(
        input.emails
          .map((item) => item.trim().toLowerCase())
          .filter((item) => item.length > 0),
      ),
    );

    if (uniqueEmails.length === 0) {
      throw new BadRequestException('Provide at least one email address');
    }
    if (uniqueEmails.length > MAX_BULK_INVITE_EMAILS) {
      throw new BadRequestException(
        `You can invite at most ${MAX_BULK_INVITE_EMAILS} people at once`,
      );
    }

    await this.resolveTargetRole(input.role, input.organizationRoleId, actor);
    this.parseExpiryDays(input.expiresInDays);

    const created: OrganizationInvitationResponseDto[] = [];
    const skipped: { email: string; reason: string }[] = [];

    for (const email of uniqueEmails) {
      try {
        const invitation = await this.createInvitation(
          {
            email,
            role: input.role,
            organizationRoleId: input.organizationRoleId,
            message: input.message,
            expiresInDays: input.expiresInDays,
          },
          actor,
        );
        created.push(invitation);
      } catch (error) {
        skipped.push({
          email,
          reason:
            error instanceof Error ? error.message : 'Unable to send invite',
        });
      }
    }

    return { created, skipped };
  }

  async resendInvitation(
    invitationId: string,
    actor?: ActiveActor,
  ): Promise<OrganizationInvitationResponseDto> {
    const existing = await this.repository.findInvitationById(invitationId);
    if (!existing) {
      throw new NotFoundException('Invitation not found');
    }
    if (isPlatformAdmin(existing.email) || isBillingReviewer(existing.email)) {
      throw new ForbiddenException(
        'Platform administrator and billing reviewer accounts must be provisioned by an operator',
      );
    }
    if (existing.status === 'ACCEPTED') {
      throw new BadRequestException(
        'Cannot resend an invitation that has already been accepted',
      );
    }

    const existingMember = await this.repository.findMemberByEmail(
      existing.email,
    );
    if (existingMember) {
      throw new ConflictException(
        `"${existing.email}" is already a member of this organization`,
      );
    }

    const existingInvite =
      await this.repository.findActivePendingInvitationByEmail(existing.email);
    if (existingInvite && existingInvite.id !== existing.id) {
      throw new ConflictException(
        `An active invitation has already been sent to "${existing.email}".`,
      );
    }

    const roleLinkMissing =
      existing.organizationRoleId !== null &&
      existing.organizationRoleId !== undefined &&
      !existing.organizationRole;
    const deletedCustomRole =
      existing.organizationRoleId === null &&
      !existing.organizationRole &&
      existing.role !== 'MEMBER' &&
      existing.role !== 'VIEWER';
    if (roleLinkMissing || deletedCustomRole) {
      throw new BadRequestException(
        'The role assigned to this invitation no longer exists. Revoke it and create a new invitation.',
      );
    }

    const resolved = await this.resolveTargetRole(
      existing.role,
      existing.organizationRoleId,
      actor,
    );

    const effectiveStatus = computeEffectiveStatus(
      existing.status,
      existing.expiresAt,
    );
    const needsNewSeat = effectiveStatus !== 'PENDING';
    const expiresAt = new Date(
      Date.now() + DEFAULT_INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    );

    const persistResend = async (
      tx?: import('../database/tenant-db.service.js').TenantTransactionClient,
      tenantId?: string,
    ) => {
      const activeInvite =
        await this.repository.findActivePendingInvitationByEmail(existing.email);
      if (activeInvite && activeInvite.id !== existing.id) {
        throw new ConflictException(
          `An active invitation has already been sent to "${existing.email}".`,
        );
      }
      if (needsNewSeat) {
        if (tx) {
          await this.entitlements?.assertMemberCapacity(1, undefined, tx);
        } else {
          await this.entitlements?.assertMemberCapacity(1);
        }
      }
      const updateData = {
        role: resolved.role,
        organizationRoleId: resolved.organizationRoleId,
        token: randomBytes(32).toString('hex'),
        status: 'PENDING' as const,
        revokedAt: null,
        expiresAt,
      };
      const audit = {
        actorId: actor?.userId ?? null,
        action: AUDIT_ACTIONS.INVITATION_RESENT,
        targetType: 'INVITATION' as const,
        metadata: {
          role: existing.organizationRole?.name ?? existing.role,
        },
      };
      return tx
        ? this.repository.updateInvitation(
            invitationId,
            updateData,
            audit,
            tx,
            tenantId,
          )
        : this.repository.updateInvitation(invitationId, updateData, audit);
    };

    const updated =
      typeof this.entitlements?.runWithQuotaLock === 'function'
        ? await this.entitlements.runWithQuotaLock('members', persistResend)
        : await persistResend();

    const delivery = await this.sendInvitationEmailSafe({
      to: updated.email,
      roleName: resolved.roleName,
      invitedByName: actor?.name ?? null,
      inviteUrl: `${getWebAppUrl()}/invite/${updated.token}`,
      message: updated.message,
      expiresAt: updated.expiresAt,
    });

    return {
      ...this.toResponse(updated, actor),
      emailSent: delivery.sent,
      emailError: delivery.error,
    };
  }

  async revokeInvitation(
    invitationId: string,
    actor?: ActiveActor,
  ): Promise<OrganizationInvitationResponseDto> {
    const existing = await this.repository.findInvitationById(invitationId);
    if (!existing) {
      throw new NotFoundException('Invitation not found');
    }
    const targetPermissions = resolveEffectivePermissions(
      existing.role,
      existing.organizationRole?.permissions,
    );
    this.assertCanGrantRole(actor, existing.role, targetPermissions);
    if (existing.status === 'ACCEPTED') {
      throw new BadRequestException(
        'Accepted invitations cannot be revoked',
      );
    }
    if (existing.status === 'REVOKED') {
      return this.toResponse(existing, actor);
    }

    const updated = await this.repository.updateInvitation(
      invitationId,
      {
        status: 'REVOKED',
        revokedAt: new Date(),
      },
      {
        actorId: actor?.userId ?? null,
        action: AUDIT_ACTIONS.INVITATION_REVOKED,
        targetType: 'INVITATION',
      },
    );

    return this.toResponse(updated, actor);
  }

  async getPublicInvitation(
    token: string,
    headers?: { cookie?: string | string[]; 'x-session-token'?: string | string[] },
  ): Promise<PublicInvitationPreviewDto> {
    const trimmed = token?.trim();
    if (!trimmed) {
      throw new BadRequestException('Invitation token is required');
    }

    const authUser = await this.resolveOptionalSessionUser(headers);
    if (
      this.launchService &&
      (!authUser || !isPlatformAdmin(authUser.email)) &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw siteNotReleasedException();
    }

    const found = await this.repository.findPublicInvitationByToken(trimmed);
    if (!found) {
      throw new NotFoundException('Invitation not found or invalid link');
    }

    const { invitation, existingUser } = found;
    if (
      invitation.tenant.status !== undefined &&
      invitation.tenant.status !== 'ACTIVE'
    ) {
      throw new ForbiddenException('This organization workspace is suspended');
    }
    const signedInMatchesEmail = Boolean(
      existingUser && authUser && authUser.id === existingUser.id,
    );
    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      roleName:
        invitation.organizationRole?.name ??
        invitation.role.charAt(0) + invitation.role.slice(1).toLowerCase(),
      status: invitation.status,
      effectiveStatus: computeEffectiveStatus(
        invitation.status,
        invitation.expiresAt,
      ),
      message: invitation.message,
      expiresAt: invitation.expiresAt,
      organization: {
        id: invitation.tenant.id,
        name: invitation.tenant.name,
        slug: invitation.tenant.slug,
        defaultLocale: invitation.tenant.defaultLocale,
      },
      invitedBy: invitation.invitedBy
        ? {
            name: invitation.invitedBy.name,
            email: invitation.invitedBy.email,
          }
        : null,
      existingUserName:
        signedInMatchesEmail && existingUser ? existingUser.name : null,
      existingUserHasPassword: Boolean(existingUser?.passwordHash),
      requiresSignIn: Boolean(existingUser),
      signedInMatchesEmail,
    };
  }

  async acceptInvitation(
    token: string,
    input: AcceptInvitationDto,
    headers?: { cookie?: string | string[]; 'x-session-token'?: string | string[] },
  ): Promise<AcceptInvitationResultDto> {
    const trimmed = token?.trim();
    if (!trimmed) {
      throw new BadRequestException('Invitation token is required');
    }

    const authUser = await this.resolveOptionalSessionUser(headers);
    if (
      this.launchService &&
      (!authUser || !isPlatformAdmin(authUser.email)) &&
      !(await this.launchService.isSiteReleased())
    ) {
      throw siteNotReleasedException();
    }

    let preferredLocale: string | null | undefined = undefined;
    if (input.preferredLocale !== undefined) {
      if (input.preferredLocale === null || input.preferredLocale === '') {
        preferredLocale = null;
      } else {
        if (typeof input.preferredLocale !== 'string') {
          throw new BadRequestException('Preferred language is invalid');
        }
        const code = input.preferredLocale.trim().toLowerCase();
        if (!SUPPORTED_LOCALE_SET.has(code)) {
          throw new BadRequestException(`Unsupported language "${code}"`);
        }
        preferredLocale = code;
      }
    }

    let passwordHash: string | undefined;
    if (input.password !== undefined) {
      const passwordError = validatePassword(input.password);
      if (passwordError) {
        throw new BadRequestException(passwordError);
      }
      passwordHash = await hashPasswordAsync(input.password);
    }

    const result = await this.repository.acceptInvitationByToken(trimmed, {
      name: typeof input.name === 'string' ? input.name : undefined,
      passwordHash,
      preferredLocale,
      authenticatedUserId: authUser?.id ?? null,
    });

    if (!result) {
      throw new NotFoundException('Invitation not found or invalid link');
    }

    if (result.invitation.tenant.status !== 'ACTIVE') {
      throw new ForbiddenException('This organization workspace is suspended');
    }

    if (!result.accepted) {
      const effective = computeEffectiveStatus(
        result.invitation.status,
        result.invitation.expiresAt,
      );
      if (effective === 'ACCEPTED') {
        throw new ConflictException('This invitation has already been accepted');
      }
      if (effective === 'REVOKED') {
        throw new GoneException('This invitation was revoked by an administrator');
      }
      throw new GoneException('This invitation link has expired');
    }

    return {
      tenantSlug: result.invitation.tenant.slug,
      tenantName: result.invitation.tenant.name,
      memberId: result.member.id,
      userId: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.member.role,
      roleName:
        result.invitation.organizationRole?.name ??
        result.member.role.charAt(0) + result.member.role.slice(1).toLowerCase(),
    };
  }

  private async resolveTargetRole(
    roleInput: MemberRole | undefined,
    organizationRoleIdInput: string | null | undefined,
    actor?: ActiveActor,
  ): Promise<{
    role: MemberRole;
    organizationRoleId: string | null;
    roleName: string;
  }> {
    await this.repository.ensureSystemRoles();

    if (
      organizationRoleIdInput !== undefined &&
      organizationRoleIdInput !== null &&
      typeof organizationRoleIdInput !== 'string'
    ) {
      throw new BadRequestException('organizationRoleId must be a string');
    }
    if (organizationRoleIdInput) {
      const orgRole = await this.repository.findRoleById(
        organizationRoleIdInput,
      );
      if (!orgRole) {
        throw new BadRequestException('Selected role does not exist');
      }
      if (!orgRole.isSystem) {
        this.entitlements?.assertFeature('customRoles');
      }
      const targetPermissions = resolveEffectivePermissions(
        orgRole.baseRole,
        orgRole.permissions,
      );
      this.assertCanGrantRole(actor, orgRole.baseRole, targetPermissions);
      return {
        role: orgRole.baseRole,
        organizationRoleId: orgRole.id,
        roleName: orgRole.name,
      };
    }

    const role: MemberRole = roleInput ?? 'MEMBER';
    if (!VALID_ROLES.has(role)) {
      throw new BadRequestException(`Invalid role "${role}"`);
    }
    const systemRole = await this.repository.findRoleBySlug(role.toLowerCase());
    const targetPermissions = resolveEffectivePermissions(
      role,
      systemRole?.permissions,
    );
    this.assertCanGrantRole(actor, role, targetPermissions);
    return {
      role,
      organizationRoleId: systemRole?.id ?? null,
      roleName:
        systemRole?.name ?? role.charAt(0) + role.slice(1).toLowerCase(),
    };
  }

  private assertCanGrantRole(
    actor: ActiveActor | undefined,
    targetRole: MemberRole,
    targetPermissions: readonly string[],
  ): void {
    if (!actor || actor.baseRole === 'OWNER') return;
    if (targetRole === 'OWNER') {
      throw new ForbiddenException('Only an Owner can invite another Owner');
    }
    if (ROLE_RANK[targetRole] > ROLE_RANK[actor.baseRole]) {
      throw new ForbiddenException(
        'You cannot invite a member with a higher role than your own',
      );
    }
    const held = new Set<string>(actor.permissions);
    if (targetPermissions.some((perm) => !held.has(perm))) {
      throw new ForbiddenException(
        'You cannot invite a member with permissions that your own role does not hold',
      );
    }
  }

  private async resolveOptionalSessionUser(headers?: {
    cookie?: string | string[];
    'x-session-token'?: string | string[];
  }): Promise<{ id: string; email: string } | null> {
    if (!headers || !this.sessionService) return null;
    const rawToken = readSessionToken(headers);
    if (!rawToken) return null;
    try {
      const resolved = await this.sessionService.resolveToken(rawToken);
      return { id: resolved.user.id, email: resolved.user.email };
    } catch {
      return null;
    }
  }

  private parseExpiryDays(value: number | undefined): number {
    if (value === undefined) return DEFAULT_INVITE_EXPIRY_DAYS;
    if (
      !Number.isInteger(value) ||
      value < MIN_INVITE_EXPIRY_DAYS ||
      value > MAX_INVITE_EXPIRY_DAYS
    ) {
      throw new BadRequestException(
        `expiresInDays must be an integer between ${MIN_INVITE_EXPIRY_DAYS} and ${MAX_INVITE_EXPIRY_DAYS}`,
      );
    }
    return value;
  }

  private toResponse(
    invitation: {
      id: string;
      email: string;
      role: MemberRole;
      organizationRoleId: string | null;
      token: string;
      status: InvitationStatus;
      message: string | null;
      expiresAt: Date;
      acceptedAt: Date | null;
      revokedAt: Date | null;
      createdAt: Date;
      organizationRole: {
        id: string;
        name: string;
        permissions?: string[];
      } | null;
      invitedBy: { id: string; name: string; email: string } | null;
      acceptedBy: { id: string; name: string; email: string } | null;
    },
    actor?: ActiveActor,
  ): OrganizationInvitationResponseDto {
    const effectiveStatus = computeEffectiveStatus(
      invitation.status,
      invitation.expiresAt,
    );
    let canExposeToken = false;
    if (effectiveStatus === 'PENDING') {
      if (!actor || actor.baseRole === 'OWNER') {
        canExposeToken = true;
      } else if (
        actor.permissions.includes(PERMISSIONS.INVITATIONS_CREATE) &&
        ROLE_RANK[invitation.role] <= ROLE_RANK[actor.baseRole] &&
        invitation.role !== 'OWNER'
      ) {
        const targetPermissions = resolveEffectivePermissions(
          invitation.role,
          invitation.organizationRole?.permissions,
        );
        const held = new Set<string>(actor.permissions);
        canExposeToken = targetPermissions.every((perm) => held.has(perm));
      }
    }

    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      organizationRoleId:
        invitation.organizationRole?.id ?? invitation.organizationRoleId,
      roleName:
        invitation.organizationRole?.name ??
        invitation.role.charAt(0) + invitation.role.slice(1).toLowerCase(),
      token: canExposeToken ? invitation.token : '',
      status: invitation.status,
      effectiveStatus,
      message: invitation.message,
      invitedBy: invitation.invitedBy,
      acceptedBy: invitation.acceptedBy,
      expiresAt: invitation.expiresAt,
      acceptedAt: invitation.acceptedAt,
      revokedAt: invitation.revokedAt,
      createdAt: invitation.createdAt,
    };
  }
}
