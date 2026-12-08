import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { OAuthProvider, Prisma } from '../generated/prisma/client.js';

const USER_AUTH_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  preferredLocale: true,
  onboardingCompletedAt: true,
  passwordHash: true,
} as const;

const TENANT_SELECT = {
  id: true,
  name: true,
  slug: true,
  plan: true,
  status: true,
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

      const linked = await tx.userOAuthAccount.upsert({
        where: {
          provider_providerAccountId: {
            provider: input.provider,
            providerAccountId: input.providerAccountId,
          },
        },
        create: {
          userId: user.id,
          provider: input.provider,
          providerAccountId: input.providerAccountId,
          email: input.email,
        },
        update: {},
        include: { user: { select: USER_AUTH_SELECT } },
      });

      return linked.user;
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
