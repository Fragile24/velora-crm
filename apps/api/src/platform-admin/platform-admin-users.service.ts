import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUserDto } from '../auth/dto/auth.dto.js';
import {
  hashPasswordAsync,
  normalizeEmail,
  validatePassword,
} from '../auth/password.util.js';
import { isPlatformAdmin } from './platform-admin.config.js';
import { SessionService } from '../auth/session.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { TenantDbService } from '../database/tenant-db.service.js';
import type {
  MemberRole,
  MemberStatus,
  Prisma,
} from '../generated/prisma/client.js';
import { AUDIT_ACTIONS } from '../organization/organization.constants.js';
import { SYSTEM_ROLE_DEFINITIONS } from '../rbac/permissions.constants.js';
import type {
  AddPlatformTenantMemberDto,
  PlatformUserListItemDto,
  ResetPlatformUserPasswordDto,
  UpdatePlatformTenantMemberDto,
} from './platform-admin.types.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_MEMBER_ROLES = new Set<MemberRole>([
  'OWNER',
  'ADMIN',
  'MEMBER',
  'VIEWER',
]);
const VALID_MEMBER_STATUSES = new Set<MemberStatus>(['ACTIVE', 'SUSPENDED']);

@Injectable()
export class PlatformAdminUsersService {
  private readonly logger = new Logger(PlatformAdminUsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantDb: TenantDbService,
    private readonly sessionService: SessionService,
  ) {}

  private async lockOrganizationOwners(
    tx: unknown,
    tenantId: string,
  ): Promise<void> {
    const client = tx as {
      $executeRaw?: (
        strings: TemplateStringsArray,
        ...values: unknown[]
      ) => Promise<unknown>;
    };
    if (typeof client.$executeRaw !== 'function') return;
    await client.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('org_owners:' || ${tenantId}))`;
  }

  async addTenantMember(
    tenantId: string,
    rawInput: AddPlatformTenantMemberDto,
    admin: AuthUserDto,
    actorSessionId?: string,
  ): Promise<void> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as AddPlatformTenantMemberDto);
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant workspace not found');
    }

    const email = normalizeEmail(input.email ?? '');
    if (!email || !EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('A valid member email is required');
    }

    const requestedRole: MemberRole = input.role ?? 'MEMBER';
    if (!VALID_MEMBER_ROLES.has(requestedRole)) {
      throw new BadRequestException('Invalid member role');
    }

    const rawPassword =
      typeof input.password === 'string' && input.password.length > 0
        ? input.password
        : null;
    if (rawPassword) {
      const passwordError = validatePassword(rawPassword);
      if (passwordError) {
        throw new BadRequestException(passwordError);
      }
    }

    const markOnboarded = input.markOnboarded !== false;
    const requestedName = typeof input.name === 'string' ? input.name.trim() : '';
    const requestedJobTitle =
      typeof input.jobTitle === 'string' ? input.jobTitle.trim() || null : null;
    const requestedDepartment =
      typeof input.department === 'string'
        ? input.department.trim() || null
        : null;
    const now = new Date();

    await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      await this.lockOrganizationOwners(tx, tenantId);
      let resolvedRole: MemberRole = requestedRole;
      let resolvedOrgRoleId: string | null = null;

      if (
        input.organizationRoleId !== undefined &&
        input.organizationRoleId !== null &&
        typeof input.organizationRoleId !== 'string'
      ) {
        throw new BadRequestException('organizationRoleId must be a string');
      }
      if (input.organizationRoleId) {
        const orgRole = await tx.organizationRole.findFirst({
          where: { id: input.organizationRoleId, tenantId },
        });
        if (!orgRole) {
          throw new NotFoundException('Organization role not found');
        }
        resolvedRole = orgRole.baseRole;
        resolvedOrgRoleId = orgRole.id;
      } else {
        const systemRole = await tx.organizationRole.findFirst({
          where: { tenantId, isSystem: true, baseRole: requestedRole },
        });
        if (systemRole) {
          resolvedOrgRoleId = systemRole.id;
        } else {
          const def = SYSTEM_ROLE_DEFINITIONS.find(
            (d) => d.baseRole === requestedRole,
          );
          if (def) {
            const createdRole = await tx.organizationRole.create({
              data: {
                tenantId,
                slug: def.slug,
                name: def.name,
                description: def.description,
                isSystem: true,
                baseRole: def.baseRole,
                permissions: [...def.permissions],
              },
            });
            resolvedOrgRoleId = createdRole.id;
          }
        }
      }

      const existingUser = await tx.user.findUnique({ where: { email } });
      let userId: string;
      let userName: string;

      if (existingUser) {
        userId = existingUser.id;
        userName = requestedName || existingUser.name;
        const userUpdate: Prisma.UserUpdateInput = {};
        if (requestedName && requestedName !== existingUser.name) {
          userUpdate.name = requestedName;
        }
        if (rawPassword) {
          if (
            isPlatformAdmin(existingUser.email) &&
            existingUser.id !== admin.id
          ) {
            throw new ForbiddenException(
              'Cannot overwrite another platform administrator password here',
            );
          }
          userUpdate.passwordHash = await hashPasswordAsync(rawPassword);
        }
        if (markOnboarded && !existingUser.onboardingCompletedAt) {
          userUpdate.onboardingCompletedAt = now;
        }
        if (Object.keys(userUpdate).length > 0) {
          await tx.user.update({
            where: { id: existingUser.id },
            data: userUpdate,
          });
          if (rawPassword) {
            const exceptSessionId =
              existingUser.id === admin.id ? actorSessionId : undefined;
            const txSessions = (
              tx as {
                userSession?: {
                  updateMany: (args: unknown) => Promise<unknown>;
                };
              }
            ).userSession;
            if (txSessions && typeof txSessions.updateMany === 'function') {
              await txSessions.updateMany({
                where: {
                  userId: existingUser.id,
                  revokedAt: null,
                  ...(exceptSessionId
                    ? { id: { not: exceptSessionId } }
                    : {}),
                },
                data: {
                  revokedAt: now,
                  revokedReason: 'PASSWORD_RESET_BY_ADMIN',
                },
              });
            } else {
              await this.sessionService.revokeAllForUser(
                existingUser.id,
                'PASSWORD_RESET_BY_ADMIN',
                exceptSessionId,
              );
            }
          }
        }
      } else {
        userName = requestedName || email.split('@')[0];
        const createdUser = await tx.user.create({
          data: {
            email,
            name: userName,
            passwordHash: rawPassword
              ? await hashPasswordAsync(rawPassword)
              : null,
            onboardingCompletedAt: markOnboarded ? now : null,
          },
        });
        userId = createdUser.id;
      }

      const existingMembership =
        typeof tx.tenantMember.findUnique === 'function'
          ? await tx.tenantMember.findUnique({
              where: { tenantId_userId: { tenantId, userId } },
              select: { id: true, role: true, status: true },
            })
          : null;
      if (
        existingMembership &&
        existingMembership.role === 'OWNER' &&
        existingMembership.status === 'ACTIVE' &&
        resolvedRole !== 'OWNER'
      ) {
        const otherOwners = await tx.tenantMember.count({
          where: {
            tenantId,
            role: 'OWNER',
            status: 'ACTIVE',
            id: { not: existingMembership.id },
          },
        });
        if (otherOwners === 0) {
          throw new BadRequestException(
            'Promote another active Owner before demoting the last Owner',
          );
        }
      }

      const member = await tx.tenantMember.upsert({
        where: { tenantId_userId: { tenantId, userId } },
        create: {
          tenantId,
          userId,
          role: resolvedRole,
          status: 'ACTIVE',
          organizationRoleId: resolvedOrgRoleId,
          jobTitle: requestedJobTitle,
          department: requestedDepartment,
        },
        update: {
          role: resolvedRole,
          status: 'ACTIVE',
          organizationRoleId: resolvedOrgRoleId,
          ...(input.jobTitle !== undefined
            ? { jobTitle: requestedJobTitle }
            : {}),
          ...(input.department !== undefined
            ? { department: requestedDepartment }
            : {}),
        },
      });

      await tx.organizationInvitation.updateMany({
        where: {
          tenantId,
          email: { equals: email, mode: 'insensitive' },
          status: 'PENDING',
        },
        data: { status: 'REVOKED', revokedAt: now },
      });

      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_MEMBER_UPSERTED,
          targetType: 'MEMBER',
          targetId: member.id,
          targetLabel: `${userName} (${email})`,
          metadata: {
            platformAdminEmail: admin.email,
            reason:
              typeof input.reason === 'string'
                ? input.reason.trim() || null
                : null,
            role: resolvedRole,
            createdNewUser: !existingUser,
            passwordSet: Boolean(rawPassword),
          },
        },
      });
    });
  }

  async updateTenantMember(
    tenantId: string,
    memberId: string,
    rawInput: UpdatePlatformTenantMemberDto,
    admin: AuthUserDto,
  ): Promise<void> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as UpdatePlatformTenantMemberDto);
    await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      await this.lockOrganizationOwners(tx, tenantId);
      const member = await tx.tenantMember.findFirst({
        where: { id: memberId, tenantId },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
      if (!member) {
        throw new NotFoundException('Member not found');
      }

      const updateData: Prisma.TenantMemberUpdateInput = {};
      let nextRole = member.role;
      let nextStatus = member.status;

      if (
        input.organizationRoleId !== undefined &&
        input.organizationRoleId !== null &&
        typeof input.organizationRoleId !== 'string'
      ) {
        throw new BadRequestException('organizationRoleId must be a string');
      }
      if (
        input.organizationRoleId !== undefined &&
        input.organizationRoleId !== null &&
        typeof input.organizationRoleId !== 'string'
      ) {
        throw new BadRequestException('organizationRoleId must be a string');
      }
      if (input.organizationRoleId) {
        const orgRole = await tx.organizationRole.findFirst({
          where: { id: input.organizationRoleId, tenantId },
        });
        if (!orgRole) {
          throw new NotFoundException('Organization role not found');
        }
        nextRole = orgRole.baseRole;
        updateData.role = orgRole.baseRole;
        updateData.organizationRole = { connect: { id: orgRole.id } };
      } else if (input.role !== undefined) {
        if (!VALID_MEMBER_ROLES.has(input.role)) {
          throw new BadRequestException('Invalid member role');
        }
        nextRole = input.role;
        updateData.role = input.role;
        const sysRole = await tx.organizationRole.findFirst({
          where: { tenantId, isSystem: true, baseRole: input.role },
        });
        if (sysRole) {
          updateData.organizationRole = { connect: { id: sysRole.id } };
        } else {
          updateData.organizationRole = { disconnect: true };
        }
      }

      if (input.status !== undefined) {
        if (!VALID_MEMBER_STATUSES.has(input.status)) {
          throw new BadRequestException('Invalid member status');
        }
        nextStatus = input.status;
        updateData.status = input.status;
      }

      const isDemotingOrSuspendingOwner =
        member.role === 'OWNER' &&
        member.status === 'ACTIVE' &&
        (nextRole !== 'OWNER' || nextStatus !== 'ACTIVE');

      if (isDemotingOrSuspendingOwner) {
        const otherOwners = await tx.tenantMember.count({
          where: {
            tenantId,
            role: 'OWNER',
            status: 'ACTIVE',
            id: { not: member.id },
          },
        });
        if (otherOwners === 0) {
          throw new BadRequestException(
            'Promote another active Owner before demoting or suspending the last Owner',
          );
        }
      }

      if (Object.keys(updateData).length > 0) {
        await tx.tenantMember.update({
          where: { id: member.id },
          data: updateData,
        });
      }

      if (input.markOnboarded === true) {
        await tx.user.update({
          where: { id: member.user.id },
          data: { onboardingCompletedAt: new Date() },
        });
      }

      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_MEMBER_UPDATED,
          targetType: 'MEMBER',
          targetId: member.id,
          targetLabel: `${member.user.name} (${member.user.email})`,
          metadata: {
            platformAdminEmail: admin.email,
            reason:
              typeof input.reason === 'string'
                ? input.reason.trim() || null
                : null,
            previousRole: member.role,
            nextRole,
            previousStatus: member.status,
            nextStatus,
            markOnboarded: Boolean(input.markOnboarded),
          },
        },
      });
    });
  }

  async removeTenantMember(
    tenantId: string,
    memberId: string,
    admin: AuthUserDto,
  ): Promise<void> {
    await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      await this.lockOrganizationOwners(tx, tenantId);
      const member = await tx.tenantMember.findFirst({
        where: { id: memberId, tenantId },
        include: { user: { select: { name: true, email: true } } },
      });
      if (!member) {
        throw new NotFoundException('Member not found');
      }

      if (member.role === 'OWNER' && member.status === 'ACTIVE') {
        const otherOwners = await tx.tenantMember.count({
          where: {
            tenantId,
            role: 'OWNER',
            status: 'ACTIVE',
            id: { not: member.id },
          },
        });
        if (otherOwners === 0) {
          throw new BadRequestException(
            'Promote another active Owner before removing the last Owner',
          );
        }
      }

      await tx.tenantMember.delete({ where: { id: member.id } });

      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.PLATFORM_ADMIN_MEMBER_REMOVED,
          targetType: 'MEMBER',
          targetId: member.id,
          targetLabel: `${member.user.name} (${member.user.email})`,
          metadata: {
            platformAdminEmail: admin.email,
            removedRole: member.role,
          },
        },
      });
    });
  }

  async revokeTenantInvitation(
    tenantId: string,
    invitationId: string,
    admin: AuthUserDto,
  ): Promise<void> {
    await this.tenantDb.withExplicitTenant(tenantId, async (tx) => {
      const invitation = await tx.organizationInvitation.findFirst({
        where: { id: invitationId, tenantId },
      });
      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }
      if (invitation.status === 'ACCEPTED') {
        throw new ConflictException('Accepted invitations cannot be revoked');
      }

      const claim = await tx.organizationInvitation.updateMany({
        where: { id: invitation.id, tenantId, status: { not: 'ACCEPTED' } },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      if (claim.count === 0) {
        throw new ConflictException('Accepted invitations cannot be revoked');
      }

      await tx.organizationAuditLog.create({
        data: {
          tenantId,
          actorId: admin.id,
          action: AUDIT_ACTIONS.INVITATION_REVOKED,
          targetType: 'INVITATION',
          targetId: invitation.id,
          targetLabel: invitation.email,
          metadata: {
            platformAdminEmail: admin.email,
            viaPlatformAdmin: true,
          },
        },
      });
    });
  }

  async listUsers(search?: string): Promise<PlatformUserListItemDto[]> {
    const query = typeof search === 'string' ? search.trim() : '';
    const now = new Date();
    const where: Prisma.UserWhereInput = query
      ? {
          OR: [
            { email: { contains: query, mode: 'insensitive' } },
            { name: { contains: query, mode: 'insensitive' } },
            { id: { equals: query } },
          ],
        }
      : {};

    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        preferredLocale: true,
        onboardingCompletedAt: true,
        passwordHash: true,
        createdAt: true,
        _count: {
          select: {
            sessions: {
              where: { revokedAt: null, expiresAt: { gt: now } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const results: PlatformUserListItemDto[] = [];
    const batchSize = 5;
    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (user) => {
          const memberships = await this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw`SELECT set_config('app.current_user_id', ${user.id}, true)`;
            return tx.tenantMember.findMany({
              where: { userId: user.id },
              include: {
                tenant: {
                  select: { id: true, name: true, slug: true, status: true },
                },
              },
              orderBy: { createdAt: 'asc' },
            });
          });

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            preferredLocale: user.preferredLocale,
            onboardingCompletedAt: user.onboardingCompletedAt,
            hasPassword: Boolean(user.passwordHash),
            activeSessions: user._count.sessions,
            createdAt: user.createdAt,
            memberships: memberships.map((m) => ({
              memberId: m.id,
              tenantId: m.tenant.id,
              tenantName: m.tenant.name,
              tenantSlug: m.tenant.slug,
              tenantStatus: m.tenant.status,
              role: m.role,
              status: m.status,
            })),
          };
        }),
      );
      results.push(...batchResults);
    }
    return results;
  }

  async resetUserPassword(
    userId: string,
    rawInput: ResetPlatformUserPasswordDto,
    admin?: AuthUserDto,
    actorSessionId?: string,
  ): Promise<{ updated: boolean; sessionsRevoked: number }> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : ({} as ResetPlatformUserPasswordDto);
    const newPassword =
      typeof input.newPassword === 'string' ? input.newPassword : '';
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      throw new BadRequestException(passwordError);
    }
    const reason =
      typeof input.reason === 'string' ? input.reason.trim() || null : null;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (admin && isPlatformAdmin(user.email) && user.id !== admin.id) {
      throw new ForbiddenException(
        'Cannot reset another platform administrator password',
      );
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPasswordAsync(newPassword) },
    });

    let sessionsRevoked = 0;
    if (input.revokeSessions !== false) {
      const exceptSessionId =
        admin && user.id === admin.id ? actorSessionId : undefined;
      const revoked = exceptSessionId
        ? await this.sessionService.revokeAllForUser(
            userId,
            'PASSWORD_RESET_BY_ADMIN',
            exceptSessionId,
          )
        : await this.sessionService.revokeAllForUser(
            userId,
            'PASSWORD_RESET_BY_ADMIN',
          );
      sessionsRevoked = revoked.count;
    }

    this.logger.log(
      `Platform admin ${admin?.email ?? 'unknown'} reset password for user ${userId} (reason=${reason ?? 'none'}, sessionsRevoked=${sessionsRevoked})`,
    );

    return { updated: true, sessionsRevoked };
  }

  async revokeUserSessions(
    userId: string,
    admin?: AuthUserDto,
    actorSessionId?: string,
  ): Promise<{ sessionsRevoked: number }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const exceptSessionId =
      admin && user.id === admin.id ? actorSessionId : undefined;
    const revoked = exceptSessionId
      ? await this.sessionService.revokeAllForUser(
          userId,
          'REVOKED_BY_ADMIN',
          exceptSessionId,
        )
      : await this.sessionService.revokeAllForUser(userId, 'REVOKED_BY_ADMIN');
    this.logger.log(
      `Platform admin ${admin?.email ?? 'unknown'} revoked ${revoked.count} session(s) for user ${userId}`,
    );
    return { sessionsRevoked: revoked.count };
  }

  async completeUserOnboarding(
    userId: string,
    admin?: AuthUserDto,
  ): Promise<{ completed: boolean }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { onboardingCompletedAt: new Date() },
    });
    this.logger.log(
      `Platform admin ${admin?.email ?? 'unknown'} completed onboarding for user ${userId}`,
    );
    return { completed: true };
  }
}
