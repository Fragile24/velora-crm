import { randomBytes } from 'node:crypto';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import {
  getPrismaConstraint,
  isPrismaUniqueConstraintError,
  rethrowPrismaError,
} from '../database/prisma-errors.js';
import type { OAuthProvider, Prisma } from '../generated/prisma/client.js';
import { SYSTEM_ROLE_DEFINITIONS } from '../rbac/permissions.constants.js';

const USER_AUTH_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  preferredLocale: true,
  emailVerifiedAt: true,
  onboardingCompletedAt: true,
  passwordHash: true,
} as const;

const TENANT_SELECT = {
  id: true,
  name: true,
  slug: true,
  plan: true,
  status: true,
  defaultLocale: true,
  timezone: true,
  defaultCurrency: true,
  dateFormat: true,
  timeFormat: true,
  weekStartsOn: true,
  fiscalYearStartMonth: true,
} as const;

const ROLE_SELECT = {
  id: true,
  name: true,
  slug: true,
  isSystem: true,
} as const;

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUserForSignIn(email: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email },
        select: USER_AUTH_SELECT,
      });
      if (!user) return null;

      await this.setCurrentUser(tx, user.id);
      const memberships = await this.loadMemberships(tx, user.id);

      return { user, memberships };
    });
  }

  findUserById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_AUTH_SELECT,
    });
  }

  resolveOAuthUser(input: {
    provider: OAuthProvider;
    providerAccountId: string;
    email: string;
    emailVerified: boolean;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.userOAuthAccount.findUnique({
        where: {
          provider_providerAccountId: {
            provider: input.provider,
            providerAccountId: input.providerAccountId,
          },
        },
        include: { user: { select: USER_AUTH_SELECT } },
      });
      if (existing) return existing.user;

      const user = await tx.user.findUnique({
        where: { email: input.email },
        select: USER_AUTH_SELECT,
      });
      if (!user) return null;

      if (!input.emailVerified) {
        throw new ForbiddenException(
          'OAuth provider email is not verified and cannot be linked automatically',
        );
      }

      const linkedAccount = await tx.userOAuthAccount.findUnique({
        where: {
          userId_provider: {
            userId: user.id,
            provider: input.provider,
          },
        },
      });
      if (linkedAccount) {
        if (linkedAccount.providerAccountId !== input.providerAccountId) {
          throw new ForbiddenException(
            'This sign-in provider is already linked to a different account identity',
          );
        }
        return user;
      }

      await tx.userOAuthAccount.create({
        data: {
          userId: user.id,
          provider: input.provider,
          providerAccountId: input.providerAccountId,
          email: input.email,
        },
      });

      if (!user.emailVerifiedAt) {
        const now = new Date();
        const mustClearPassword = Boolean(user.passwordHash);
        await tx.user.update({
          where: { id: user.id },
          data: {
            emailVerifiedAt: now,
            ...(mustClearPassword ? { passwordHash: null } : {}),
          },
        });
        if (mustClearPassword && tx.userSession) {
          await tx.userSession.updateMany({
            where: { userId: user.id, revokedAt: null },
            data: {
              revokedAt: now,
              revokedReason: 'OAUTH_ACCOUNT_LINKED',
            },
          });
        }
      }

      return user;
    });
  }

  findMembershipsForUser(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.setCurrentUser(tx, userId);
      return this.loadMemberships(tx, userId);
    });
  }

  findUserWithPassword(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });
  }

  updateUserProfile(userId: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        preferredLocale: true,
      },
    });
  }

  updatePassword(userId: string, passwordHash: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
      select: { id: true },
    });
  }

  async createAccountWithWorkspace(input: {
    name: string;
    email: string;
    passwordHash: string;
    workspaceName: string;
    defaultLocale: string;
    timezone: string;
    defaultCurrency: string;
  }) {
    const maxAttempts = 3;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const existingUser = await tx.user.findUnique({
            where: { email: input.email },
            select: { id: true },
          });
          if (existingUser) {
            return null;
          }

          const baseSlug = await this.reserveUniqueTenantSlug(
            tx,
            input.workspaceName,
          );
          const slug =
            attempt === 0
              ? baseSlug
              : `${baseSlug}-${randomBytes(3).toString('hex')}`;

          const user = await tx.user.create({
            data: {
              email: input.email,
              name: input.name,
              passwordHash: input.passwordHash,
              preferredLocale: input.defaultLocale,
            },
            select: USER_AUTH_SELECT,
          });

          const tenant = await tx.tenant.create({
            data: {
              name: input.workspaceName,
              slug,
              plan: 'FREE',
              defaultLocale: input.defaultLocale,
              timezone: input.timezone,
              defaultCurrency: input.defaultCurrency,
            },
            select: TENANT_SELECT,
          });

          await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;
          await this.setCurrentUser(tx, user.id);

          let ownerRole: {
            id: string;
            name: string;
            slug: string;
            isSystem: boolean;
          } | null = null;

          for (const def of SYSTEM_ROLE_DEFINITIONS) {
            const createdRole = await tx.organizationRole.create({
              data: {
                tenantId: tenant.id,
                slug: def.slug,
                name: def.name,
                description: def.description,
                isSystem: true,
                baseRole: def.baseRole,
                permissions: [...def.permissions],
              },
              select: ROLE_SELECT,
            });
            if (def.baseRole === 'OWNER') {
              ownerRole = createdRole;
            }
          }

          const member = await tx.tenantMember.create({
            data: {
              tenantId: tenant.id,
              userId: user.id,
              role: 'OWNER',
              status: 'ACTIVE',
              organizationRoleId: ownerRole?.id ?? null,
            },
          });

          return {
            user,
            memberships: [
              {
                role: member.role,
                organizationRoleId: ownerRole?.id ?? null,
                organizationRole: ownerRole,
                tenant,
              },
            ],
          };
        });
      } catch (error) {
        if (isPrismaUniqueConstraintError(error)) {
          const target = getPrismaConstraint(error);
          if (target.includes('slug') && attempt < maxAttempts - 1) {
            continue;
          }
          if (target.includes('email')) {
            return null;
          }
        }
        rethrowPrismaError(error, {
          conflict: 'An account with this email already exists',
        });
      }
    }
    return null;
  }

  private async reserveUniqueTenantSlug(
    tx: Prisma.TransactionClient,
    workspaceName: string,
  ): Promise<string> {
    const base =
      workspaceName
        .replace(/[đĐ]/g, 'd')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'workspace';

    let candidate = base;
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await tx.tenant.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
      candidate = `${base}-${randomBytes(3).toString('hex')}`;
    }

    return `${base}-${randomBytes(5).toString('hex')}`;
  }

  private async loadMemberships(tx: Prisma.TransactionClient, userId: string) {
    const memberships = await tx.tenantMember.findMany({
      where: { userId, status: 'ACTIVE' },
      include: { tenant: { select: TENANT_SELECT } },
      orderBy: { createdAt: 'asc' },
    });

    const active = memberships.filter(
      (membership) => membership.tenant.status === 'ACTIVE',
    );

    const withRoles = [];
    for (const membership of active) {
      let organizationRole: {
        id: string;
        name: string;
        slug: string;
        isSystem: boolean;
      } | null = null;

      if (membership.organizationRoleId) {
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${membership.tenantId}, true)`;
        organizationRole = await tx.organizationRole.findUnique({
          where: { id: membership.organizationRoleId },
          select: ROLE_SELECT,
        });
      }

      withRoles.push({ ...membership, organizationRole });
    }

    return withRoles;
  }

  private setCurrentUser(tx: Prisma.TransactionClient, userId: string) {
    return tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
  }
}
