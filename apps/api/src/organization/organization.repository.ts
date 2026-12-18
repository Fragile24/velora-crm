import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  isBillingReviewer,
  isStripePastDueExpired,
} from '../billing/billing.config.js';
import {
  getNextUpgradePlan,
  getPlanDefinition,
  getPlanLabel,
} from '../billing/billing.constants.js';
import type {
  AuditTargetType,
  InvitationStatus,
  MemberRole,
  MemberStatus,
  Prisma,
  TenantPlan,
} from '../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import { rethrowPrismaError } from '../database/prisma-errors.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import {
  TenantDbService,
  type TenantTransactionClient,
} from '../database/tenant-db.service.js';
import { SYSTEM_ROLE_DEFINITIONS } from '../rbac/permissions.constants.js';
export interface AuditLogInput {
  actorId?: string | null;
  action: string;
  targetType: AuditTargetType;
  targetId?: string | null;
  targetLabel?: string | null;
  metadata?: Prisma.InputJsonValue;
}
const MEMBER_INCLUDE = {
  user: {
    select: { id: true, name: true, email: true, preferredLocale: true },
  },
  organizationRole: {
    select: {
      id: true,
      name: true,
      slug: true,
      isSystem: true,
      baseRole: true,
      permissions: true,
    },
  },
} as const;
const INVITATION_INCLUDE = {
  organizationRole: {
    select: {
      id: true,
      name: true,
      slug: true,
      baseRole: true,
      permissions: true,
    },
  },
  invitedBy: {
    select: { id: true, name: true, email: true },
  },
  acceptedBy: {
    select: { id: true, name: true, email: true },
  },
} as const;
@Injectable()
export class OrganizationRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantDb: TenantDbService,
  ) {}
  async getOrganizationWithStats(tenantId: string) {
    const [tenant, stats] = await Promise.all([
      this.prisma.tenant.findUnique({ where: { id: tenantId } }),
      this.tenantDb.withTenant(async (tx, activeTenantId) => {
        const now = new Date();
        const [
          activeMembers,
          suspendedMembers,
          pendingInvitations,
          customRoles,
        ] = await Promise.all([
          tx.tenantMember.count({
            where: { tenantId: activeTenantId, status: 'ACTIVE' },
          }),
          tx.tenantMember.count({
            where: { tenantId: activeTenantId, status: 'SUSPENDED' },
          }),
          tx.organizationInvitation.count({
            where: {
              tenantId: activeTenantId,
              status: 'PENDING',
              expiresAt: { gt: now },
            },
          }),
          tx.organizationRole.count({
            where: { tenantId: activeTenantId, isSystem: false },
          }),
        ]);
        return {
          activeMembers,
          suspendedMembers,
          pendingInvitations,
          customRoles,
        };
      }),
    ]);
    return { tenant, stats };
  }
  async updateTenantSettings(
    tenantId: string,
    data: Prisma.TenantUpdateInput,
    audit?: AuditLogInput,
  ) {
    return this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      const updated = await tx.tenant.update({
        where: { id: tenantId },
        data,
      });
      if (audit) {
        await this.writeAuditLog(tx, tenantId, audit);
      }
      return updated;
    });
  }
  updateUserPreferredLocale(userId: string, preferredLocale: string | null) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { preferredLocale },
      select: { id: true, preferredLocale: true },
    });
  }
  async ensureSystemRoles() {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const existing = await tx.organizationRole.findMany({
        where: { tenantId },
        select: { slug: true },
      });
      const existingSlugs = new Set(existing.map((r) => r.slug));
      const missing = SYSTEM_ROLE_DEFINITIONS.filter(
        (def) => !existingSlugs.has(def.slug),
      );
      if (missing.length === 0) return;
      await tx.organizationRole.createMany({
        data: missing.map((def) => ({
          tenantId,
          slug: def.slug,
          name: def.name,
          description: def.description,
          isSystem: true,
          baseRole: def.baseRole,
          permissions: [...def.permissions],
        })),
        skipDuplicates: true,
      });
    });
  }
  async listRoles() {
    await this.ensureSystemRoles();
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.organizationRole.findMany({
        where: { tenantId },
        include: {
          _count: { select: { members: true } },
        },
        orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
      }),
    );
  }
  findRoleById(roleId: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.organizationRole.findFirst({
        where: { id: roleId, tenantId },
        include: { _count: { select: { members: true } } },
      }),
    );
  }
  findRoleBySlug(slug: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.organizationRole.findUnique({
        where: { tenantId_slug: { tenantId, slug } },
      }),
    );
  }
  countPendingInvitationsForRole(roleId: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.organizationInvitation.count({
        where: {
          tenantId,
          organizationRoleId: roleId,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
      }),
    );
  }
  async createRole(
    input: {
      name: string;
      slug: string;
      description: string | null;
      baseRole: MemberRole;
      permissions: string[];
    },
    audit: AuditLogInput,
  ) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const created = await tx.organizationRole.create({
          data: {
            tenantId,
            name: input.name,
            slug: input.slug,
            description: input.description,
            isSystem: false,
            baseRole: input.baseRole,
            permissions: input.permissions,
          },
          include: { _count: { select: { members: true } } },
        });
        await this.writeAuditLog(tx, tenantId, {
          ...audit,
          targetId: created.id,
          targetLabel: created.name,
        });
        return created;
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: `A role named "${input.name}" already exists`,
      });
    }
  }
  async updateRole(
    roleId: string,
    data: Prisma.OrganizationRoleUpdateInput,
    audit: AuditLogInput,
  ) {
    try {
      return await this.tenantDb.withTenant(async (tx, tenantId) => {
        const updated = await tx.organizationRole.update({
          where: { id: roleId },
          data,
          include: { _count: { select: { members: true } } },
        });
        await this.writeAuditLog(tx, tenantId, {
          ...audit,
          targetId: updated.id,
          targetLabel: updated.name,
        });
        return updated;
      });
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'A role with that name already exists',
        notFound: 'Role not found',
      });
    }
  }
  async deleteRole(roleId: string, audit: AuditLogInput) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('org_roles:' || ${tenantId}))`;
      const role = await tx.organizationRole.findFirst({
        where: { id: roleId, tenantId },
        include: { _count: { select: { members: true } } },
      });
      if (!role) throw new NotFoundException('Role not found');
      if (role.isSystem) {
        throw new BadRequestException('System roles cannot be deleted');
      }
      if (role._count.members > 0) {
        throw new ConflictException(
          `Cannot delete "${role.name}" while ${role._count.members} member(s) are assigned to it`,
        );
      }
      const pendingInvites = await tx.organizationInvitation.count({
        where: {
          tenantId,
          organizationRoleId: roleId,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
      });
      if (pendingInvites > 0) {
        throw new ConflictException(
          `Cannot delete "${role.name}" while ${pendingInvites} pending invitation(s) reference it. Revoke them first.`,
        );
      }
      await tx.organizationInvitation.deleteMany({
        where: {
          tenantId,
          organizationRoleId: roleId,
          status: { not: 'ACCEPTED' },
        },
      });
      const deleted = await tx.organizationRole.delete({
        where: { id: roleId },
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: deleted.id,
        targetLabel: deleted.name,
      });
      return deleted;
    });
  }
  listMembers(filters?: {
    search?: string;
    status?: MemberStatus;
    role?: MemberRole;
  }) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where: Prisma.TenantMemberWhereInput = { tenantId };
      if (filters?.status) where.status = filters.status;
      if (filters?.role) where.role = filters.role;
      if (filters?.search) {
        where.OR = [
          { user: { name: { contains: filters.search, mode: 'insensitive' } } },
          {
            user: { email: { contains: filters.search, mode: 'insensitive' } },
          },
          { jobTitle: { contains: filters.search, mode: 'insensitive' } },
          { department: { contains: filters.search, mode: 'insensitive' } },
        ];
      }
      return tx.tenantMember.findMany({
        where,
        include: MEMBER_INCLUDE,
        orderBy: { createdAt: 'asc' },
      });
    });
  }
  findMemberById(memberId: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.tenantMember.findFirst({
        where: { id: memberId, tenantId },
        include: MEMBER_INCLUDE,
      }),
    );
  }
  findMemberByEmail(email: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.tenantMember.findFirst({
        where: {
          tenantId,
          user: { email: { equals: email, mode: 'insensitive' } },
        },
        include: MEMBER_INCLUDE,
      }),
    );
  }
  async createMemberAccount(
    input: {
      name: string;
      email: string;
      passwordHash: string;
      role: MemberRole;
      organizationRoleId: string | null;
      jobTitle: string | null;
      department: string | null;
      roleLabel: string;
    },
    audit: AuditLogInput,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('quota:members:' || ${tenantId}))`;
      await this.lockAndVerifyRole(tx, tenantId, input.organizationRoleId);
      const existingUser = await tx.user.findUnique({
        where: { email: input.email },
        select: { id: true },
      });
      if (existingUser) {
        throw new ConflictException(
          'An account with this email already exists. Send an organization invitation instead.',
        );
      }
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
        },
        select: { id: true },
      });
      const member = await tx.tenantMember.create({
        data: {
          tenantId,
          userId: user.id,
          role: input.role,
          organizationRoleId: input.organizationRoleId,
          jobTitle: input.jobTitle,
          department: input.department,
        },
        include: MEMBER_INCLUDE,
      });
      await tx.organizationInvitation.updateMany({
        where: {
          tenantId,
          email: { equals: input.email, mode: 'insensitive' },
          status: 'PENDING',
        },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: member.id,
        targetLabel: member.user.email,
        metadata: {
          role: input.roleLabel,
          accountCreated: true,
        },
      });
      return { member, accountCreated: true };
    };
    try {
      return outerTx && outerTenantId
        ? await run(outerTx, outerTenantId)
        : await this.tenantDb.withTenant(run);
    } catch (error) {
      rethrowPrismaError(error, {
        conflict: 'An account with this email already exists',
      });
    }
  }
  countActiveOwners() {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.tenantMember.count({
        where: { tenantId, role: 'OWNER', status: 'ACTIVE' },
      }),
    );
  }
  updateMember(
    memberId: string,
    data: Prisma.TenantMemberUncheckedUpdateInput,
    audit: AuditLogInput,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('org_owners:' || ${tenantId}))`;
      await this.lockAndVerifyRole(tx, tenantId, data.organizationRoleId);
      const existing = await tx.tenantMember.findFirst({
        where: { id: memberId, tenantId },
        select: { role: true, status: true },
      });
      if (
        existing &&
        existing.role === 'OWNER' &&
        existing.status === 'ACTIVE' &&
        ((data.role && data.role !== 'OWNER') || data.status === 'SUSPENDED')
      ) {
        const otherOwners = await tx.tenantMember.count({
          where: { tenantId, role: 'OWNER', status: 'ACTIVE', id: { not: memberId } },
        });
        if (otherOwners === 0) {
          throw new BadRequestException(
            'Organization must retain at least one active Owner.',
          );
        }
      }
      const updated = await tx.tenantMember.update({
        where: { id: memberId },
        data,
        include: MEMBER_INCLUDE,
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: updated.id,
        targetLabel: updated.user.email,
      });
      return updated;
    };
    return outerTx && outerTenantId
      ? run(outerTx, outerTenantId)
      : this.tenantDb.withTenant(run);
  }
  removeMember(memberId: string, audit: AuditLogInput) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('org_owners:' || ${tenantId}))`;
      const existing = await tx.tenantMember.findFirst({
        where: { id: memberId, tenantId },
        select: { role: true, status: true },
      });
      if (
        existing &&
        existing.role === 'OWNER' &&
        existing.status === 'ACTIVE'
      ) {
        const otherOwners = await tx.tenantMember.count({
          where: { tenantId, role: 'OWNER', status: 'ACTIVE', id: { not: memberId } },
        });
        if (otherOwners === 0) {
          throw new BadRequestException(
            'Cannot remove the last active Owner. Transfer ownership first.',
          );
        }
      }
      const removed = await tx.tenantMember.delete({
        where: { id: memberId },
        include: { user: { select: { email: true, name: true } } },
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: removed.id,
        targetLabel: removed.user.email,
      });
      return removed;
    });
  }
  transferOwnership(
    currentOwnerMemberId: string,
    targetMemberId: string,
    ownerRoleId: string | null,
    adminRoleId: string | null,
    audit: AuditLogInput,
  ) {
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('org_owners:' || ${tenantId}))`;
      const currentOwner = await tx.tenantMember.findFirst({
        where: { id: currentOwnerMemberId, tenantId },
        select: { role: true, status: true },
      });
      const isActiveOwner =
        currentOwner?.role === 'OWNER' && currentOwner.status === 'ACTIVE';
      if (!isActiveOwner) {
        throw new ForbiddenException(
          'Only an active Owner can transfer organization ownership',
        );
      }
      const target = await tx.tenantMember.findFirst({
        where: { id: targetMemberId, tenantId },
        select: { status: true },
      });
      if (!target || target.status !== 'ACTIVE') {
        throw new BadRequestException(
          'Ownership can only be transferred to an active member',
        );
      }
      await tx.tenantMember.update({
        where: { id: currentOwnerMemberId },
        data: { role: 'ADMIN', organizationRoleId: adminRoleId },
      });
      const newOwner = await tx.tenantMember.update({
        where: { id: targetMemberId },
        data: { role: 'OWNER', organizationRoleId: ownerRoleId },
        include: MEMBER_INCLUDE,
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: newOwner.id,
        targetLabel: newOwner.user.email,
      });
      return newOwner;
    });
  }
  listInvitations(filters?: { status?: InvitationStatus; search?: string }) {
    return this.tenantDb.withTenant((tx, tenantId) => {
      const where: Prisma.OrganizationInvitationWhereInput = { tenantId };
      if (filters?.status) where.status = filters.status;
      if (filters?.search) {
        where.email = { contains: filters.search, mode: 'insensitive' };
      }
      return tx.organizationInvitation.findMany({
        where,
        include: INVITATION_INCLUDE,
        orderBy: { createdAt: 'desc' },
      });
    });
  }
  findInvitationById(invitationId: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.organizationInvitation.findFirst({
        where: { id: invitationId, tenantId },
        include: INVITATION_INCLUDE,
      }),
    );
  }
  findActivePendingInvitationByEmail(email: string) {
    return this.tenantDb.withTenant((tx, tenantId) =>
      tx.organizationInvitation.findFirst({
        where: {
          tenantId,
          email: { equals: email, mode: 'insensitive' },
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
        include: INVITATION_INCLUDE,
      }),
    );
  }
  createInvitation(
    input: {
      email: string;
      role: MemberRole;
      organizationRoleId: string | null;
      token: string;
      message: string | null;
      invitedById: string | null;
      expiresAt: Date;
    },
    audit: AuditLogInput,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    if (isPlatformAdmin(input.email) || isBillingReviewer(input.email))
      throw new ForbiddenException(
        'Platform administrator and billing reviewer accounts must be provisioned by an operator',
      );
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('quota:members:' || ${tenantId}))`;
      await this.lockAndVerifyRole(tx, tenantId, input.organizationRoleId);
      const created = await tx.organizationInvitation.create({
        data: {
          tenantId,
          email: input.email,
          role: input.role,
          organizationRoleId: input.organizationRoleId,
          token: input.token,
          status: 'PENDING',
          message: input.message,
          invitedById: input.invitedById,
          expiresAt: input.expiresAt,
        },
        include: INVITATION_INCLUDE,
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: created.id,
        targetLabel: created.email,
      });
      return created;
    };
    return outerTx && outerTenantId
      ? run(outerTx, outerTenantId)
      : this.tenantDb.withTenant(run);
  }
  updateInvitation(
    invitationId: string,
    data: Prisma.OrganizationInvitationUncheckedUpdateInput,
    audit: AuditLogInput,
    outerTx?: TenantTransactionClient,
    outerTenantId?: string,
  ) {
    const run = async (tx: TenantTransactionClient, tenantId: string) => {
      await this.lockAndVerifyRole(tx, tenantId, data.organizationRoleId);
      const claim = await tx.organizationInvitation.updateMany({
        where: {
          id: invitationId,
          tenantId,
          status: { not: 'ACCEPTED' },
        },
        data,
      });
      if (claim.count === 0) {
        const existing = await tx.organizationInvitation.findFirst({
          where: { id: invitationId, tenantId },
          select: { status: true },
        });
        if (existing?.status === 'ACCEPTED') {
          throw new ConflictException(
            'This invitation has already been accepted and can no longer be changed.',
          );
        }
        throw new NotFoundException('Invitation not found');
      }
      const updated = await tx.organizationInvitation.findFirstOrThrow({
        where: { id: invitationId, tenantId },
        include: INVITATION_INCLUDE,
      });
      await this.writeAuditLog(tx, tenantId, {
        ...audit,
        targetId: updated.id,
        targetLabel: updated.email,
      });
      return updated;
    };
    return outerTx && outerTenantId
      ? run(outerTx, outerTenantId)
      : this.tenantDb.withTenant(run);
  }
  // RLS policy requires app.current_invite_token first, then binds app.current_tenant_id for the role join.
  findPublicInvitationByToken(token: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_invite_token', ${token}, true)`;
      const rawInvite = await tx.organizationInvitation.findUnique({
        where: { token },
        select: { id: true, tenantId: true, email: true },
      });
      if (!rawInvite) return null;
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${rawInvite.tenantId}, true)`;
      const [invitation, existingUser] = await Promise.all([
        tx.organizationInvitation.findUnique({
          where: { id: rawInvite.id },
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                defaultLocale: true,
                status: true,
              },
            },
            organizationRole: {
              select: { id: true, name: true, slug: true },
            },
            invitedBy: {
              select: { name: true, email: true },
            },
          },
        }),
        tx.user.findUnique({
          where: { email: rawInvite.email },
          select: { id: true, name: true, passwordHash: true },
        }),
      ]);
      return invitation ? { invitation, existingUser } : null;
    });
  }
  acceptInvitationByToken(
    token: string,
    input: {
      name?: string;
      passwordHash?: string;
      preferredLocale?: string | null;
      authenticatedUserId?: string | null;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_invite_token', ${token}, true)`;
      const rawInvite = await tx.organizationInvitation.findUnique({
        where: { token },
        select: { id: true, tenantId: true },
      });
      if (!rawInvite) return null;
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${rawInvite.tenantId}, true)`;
      // Serialize concurrent seat acceptances for this workspace.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('quota_lock:members:' || ${rawInvite.tenantId}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('quota:members:' || ${rawInvite.tenantId}))`;
      const invitation = await tx.organizationInvitation.findUnique({
        where: { id: rawInvite.id },
        include: {
          tenant: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              plan: true,
              billingSubscription: {
                select: {
                  plan: true,
                  status: true,
                  provider: true,
                  currentPeriodStart: true,
                  currentPeriodEnd: true,
                  stripeSubscriptionId: true,
                },
              },
            },
          },
          organizationRole: {
            select: { id: true, name: true, slug: true, baseRole: true },
          },
        },
      });
      if (!invitation) return null;
      const roleLinkMissing =
        invitation.organizationRoleId !== null &&
        invitation.organizationRoleId !== undefined &&
        !invitation.organizationRole;
      const deletedCustomRole =
        invitation.organizationRoleId === null &&
        !invitation.organizationRole &&
        invitation.role !== 'MEMBER' &&
        invitation.role !== 'VIEWER';
      if (roleLinkMissing || deletedCustomRole) {
        throw new BadRequestException(
          'The role assigned to this invitation no longer exists',
        );
      }
      if (
        invitation.status !== 'PENDING' ||
        invitation.expiresAt.getTime() <= Date.now()
      ) {
        return { invitation, accepted: false as const };
      }
      if (invitation.tenant.status !== 'ACTIVE') {
        throw new ForbiddenException('This organization workspace is suspended');
      }
      const fallbackName = invitation.email.split('@')[0] || 'Member';
      const normalizedName = input.name?.trim();
      const existingUser = await tx.user.findUnique({
        where: { email: invitation.email },
        select: {
          id: true,
          email: true,
          name: true,
          passwordHash: true,
        },
      });
      if (existingUser) {
        if (input.authenticatedUserId !== existingUser.id) {
          throw new UnauthorizedException(
            'Sign in with the invited account before accepting this invitation',
          );
        }
        const existingMembership = await tx.tenantMember.findUnique({
          where: {
            tenantId_userId: {
              tenantId: invitation.tenantId,
              userId: existingUser.id,
            },
          },
          select: { id: true },
        });
        if (existingMembership) {
          throw new ConflictException(
            'This account is already a member of this organization',
          );
        }
      } else {
        if (
          isPlatformAdmin(invitation.email) ||
          isBillingReviewer(invitation.email)
        ) {
          throw new ForbiddenException(
            'Platform administrator and billing reviewer accounts must be provisioned by an operator',
          );
        }
        if (!input.passwordHash) {
          throw new BadRequestException(
            'Create a password to finish joining this workspace',
          );
        }
      }
      // Compute the workspace's true effective plan (handling expired paid periods)
      // and enforce maxMembers even if the plan downgraded since invite creation.
      const sub = invitation.tenant.billingSubscription;
      const nowMs = Date.now();
      let effectivePlan: TenantPlan = invitation.tenant.plan ?? 'FREE';
      if (
        effectivePlan !== 'FREE' &&
        sub &&
        (sub.status === 'CANCELED' ||
          ((sub.provider !== 'STRIPE' || !sub.stripeSubscriptionId) &&
            sub.currentPeriodEnd &&
            sub.currentPeriodEnd.getTime() <= nowMs) ||
          (sub.provider === 'STRIPE' &&
            sub.stripeSubscriptionId &&
            sub.status === 'PAST_DUE' &&
            isStripePastDueExpired(sub)))
      ) {
        effectivePlan = 'FREE';
      }
      const maxMembers = getPlanDefinition(effectivePlan).limits.maxMembers;
      if (maxMembers !== null) {
        const activeMembers = await tx.tenantMember.count({
          where: { tenantId: invitation.tenantId, status: 'ACTIVE' },
        });
        if (activeMembers + 1 > maxMembers) {
          throw new ForbiddenException({
            statusCode: 403,
            code: 'PLAN_LIMIT_REACHED',
            limitKey: 'maxMembers',
            current: activeMembers,
            limit: maxMembers,
            currentPlan: effectivePlan,
            requiredPlan: getNextUpgradePlan(effectivePlan),
            message: `This workspace has reached its ${getPlanLabel(effectivePlan)} plan limit of ${maxMembers} team members. Ask an administrator to upgrade before accepting.`,
          });
        }
      }
      const claim = await tx.organizationInvitation.updateMany({
        where: {
          id: invitation.id,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
        data: {
          status: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });
      if (claim.count === 0) {
        return { invitation, accepted: false as const };
      }
      const user = existingUser
        ? existingUser
        : await tx.user.create({
            data: {
              email: invitation.email,
              name: normalizedName || fallbackName,
              passwordHash: input.passwordHash ?? null,
              preferredLocale: input.preferredLocale ?? null,
            },
          });
      await tx.organizationInvitation.update({
        where: { id: invitation.id },
        data: { acceptedById: user.id },
      });
      const resolvedRole =
        invitation.organizationRole?.baseRole ?? invitation.role;
      const member = await tx.tenantMember.create({
        data: {
          tenantId: invitation.tenantId,
          userId: user.id,
          role: resolvedRole,
          organizationRoleId: invitation.organizationRoleId,
          status: 'ACTIVE',
        },
      });
      await this.writeAuditLog(tx, invitation.tenantId, {
        actorId: user.id,
        action: 'INVITATION_ACCEPTED',
        targetType: 'INVITATION',
        targetId: invitation.id,
        targetLabel: invitation.email,
        metadata: {
          role: invitation.organizationRole?.name ?? resolvedRole,
        },
      });
      return {
        invitation,
        accepted: true as const,
        member,
        user,
      };
    });
  }
  listAuditLogs(options?: { action?: string; limit?: number }) {
    const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
    return this.tenantDb.withTenant(async (tx, tenantId) => {
      const where: Prisma.OrganizationAuditLogWhereInput = { tenantId };
      if (options?.action) {
        where.action = options.action;
      }
      const [items, total] = await Promise.all([
        tx.organizationAuditLog.findMany({
          where,
          include: {
            actor: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        }),
        tx.organizationAuditLog.count({ where }),
      ]);
      return { items, total };
    });
  }
  private async lockAndVerifyRole(
    tx: TenantTransactionClient,
    tenantId: string,
    roleId: unknown,
  ) {
    if (typeof roleId !== 'string') return;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('org_roles:' || ${tenantId}))`;
    const role = await tx.organizationRole.findFirst({
      where: { id: roleId, tenantId },
      select: { id: true },
    });
    if (!role) {
      throw new BadRequestException('Selected role does not exist');
    }
  }
  private async writeAuditLog(
    tx: TenantTransactionClient,
    tenantId: string,
    audit: AuditLogInput,
  ) {
    await tx.organizationAuditLog.create({
      data: {
        tenantId,
        actorId: audit.actorId ?? null,
        action: audit.action,
        targetType: audit.targetType,
        targetId: audit.targetId ?? null,
        targetLabel: audit.targetLabel ?? null,
        metadata: audit.metadata,
      },
    });
  }
}