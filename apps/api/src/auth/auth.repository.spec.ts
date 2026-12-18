import { ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../database/prisma.service.js';
import { AuthRepository } from './auth.repository.js';

describe('AuthRepository OAuth identities', () => {
  it('auto-links a provider identity to an existing account by email', async () => {
    const user = {
      id: 'user_1',
      name: 'Elena Vance',
      email: 'elena@northstar.io',
      avatarUrl: null,
      preferredLocale: null,
      passwordHash: 'scrypt$salt$hash',
    };
    const tx = {
      userOAuthAccount: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'oauth_1' }),
      },
      userSession: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue(user),
        update: vi.fn().mockResolvedValue({ ...user, emailVerifiedAt: new Date(), passwordHash: null }),
      },
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new AuthRepository(
      prisma as unknown as PrismaService,
    );

    const resolved = await repository.resolveOAuthUser({
      provider: 'GOOGLE',
      providerAccountId: 'google-sub-1',
      email: 'elena@northstar.io',
      emailVerified: true,
    });

    expect(resolved).toEqual(user);
    expect(tx.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'elena@northstar.io' },
      select: expect.any(Object),
    });
    expect(tx.userOAuthAccount.create).toHaveBeenCalledWith({
      data: {
        userId: 'user_1',
        provider: 'GOOGLE',
        providerAccountId: 'google-sub-1',
        email: 'elena@northstar.io',
      },
    });
    expect(tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user_1' },
        data: expect.objectContaining({ passwordHash: null }),
      }),
    );
    expect(tx.userSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user_1', revokedAt: null },
      }),
    );
  });

  it('refuses auto-linking when the OAuth provider email is unverified', async () => {
    const tx = {
      userOAuthAccount: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn(),
        update: vi.fn(),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'user_1',
          email: 'elena@northstar.io',
        }),
      },
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new AuthRepository(
      prisma as unknown as PrismaService,
    );

    await expect(
      repository.resolveOAuthUser({
        provider: 'GOOGLE',
        providerAccountId: 'google-sub-2',
        email: 'elena@northstar.io',
        emailVerified: false,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(tx.userOAuthAccount.create).not.toHaveBeenCalled();
  });

  it('returns null when no Velora account uses the provider email', async () => {
    const tx = {
      userOAuthAccount: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn(),
        update: vi.fn(),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new AuthRepository(
      prisma as unknown as PrismaService,
    );

    await expect(
      repository.resolveOAuthUser({
        provider: 'MICROSOFT',
        providerAccountId: 'ms-1',
        email: 'nobody@example.com',
        emailVerified: true,
      }),
    ).resolves.toBeNull();
    expect(tx.userOAuthAccount.create).not.toHaveBeenCalled();
  });
});

describe('AuthRepository createAccountWithWorkspace', () => {
  it('provisions user, tenant with normalized slug, system roles, and owner membership', async () => {
    const createdUser = {
      id: 'user_new',
      name: 'Lan Tran',
      email: 'lan@congty.vn',
      avatarUrl: null,
      preferredLocale: 'vi',
      onboardingCompletedAt: null,
      passwordHash: 'scrypt$salt$hash',
    };
    const createdTenant = {
      id: 'tenant_new',
      name: 'Công ty Đại Nam',
      slug: 'cong-ty-dai-nam',
      plan: 'FREE',
      status: 'ACTIVE',
    };

    const tx = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue(createdUser),
      },
      tenant: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue(createdTenant),
      },
      organizationRole: {
        create: vi.fn().mockImplementation(({ data }) => ({
          id: `role_${data.slug}`,
          name: data.name,
          slug: data.slug,
          isSystem: true,
        })),
      },
      tenantMember: {
        create: vi.fn().mockResolvedValue({
          id: 'member_1',
          role: 'OWNER',
        }),
      },
      $executeRaw: vi.fn().mockResolvedValue(1),
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new AuthRepository(
      prisma as unknown as PrismaService,
    );

    const created = await repository.createAccountWithWorkspace({
      name: 'Lan Tran',
      email: 'lan@congty.vn',
      passwordHash: 'scrypt$salt$hash',
      workspaceName: 'Công ty Đại Nam',
      defaultLocale: 'vi',
      timezone: 'Asia/Ho_Chi_Minh',
      defaultCurrency: 'VND',
    });

    expect(tx.tenant.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: 'cong-ty-dai-nam',
          plan: 'FREE',
          defaultLocale: 'vi',
          defaultCurrency: 'VND',
        }),
      }),
    );
    expect(tx.organizationRole.create).toHaveBeenCalledTimes(4);
    expect(tx.tenantMember.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: 'tenant_new',
        userId: 'user_new',
        role: 'OWNER',
        status: 'ACTIVE',
        organizationRoleId: 'role_owner',
      }),
    });
    expect(created?.memberships[0].organizationRole?.slug).toBe('owner');
  });

  it('appends a suffix when the base workspace slug is already taken', async () => {
    const tx = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'user_2',
          name: 'Sam',
          email: 'sam@acme.io',
          avatarUrl: null,
          preferredLocale: 'en',
          onboardingCompletedAt: null,
          passwordHash: 'scrypt$salt$hash',
        }),
      },
      tenant: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: 'existing_tenant' })
          .mockResolvedValueOnce(null),
        create: vi.fn().mockImplementation(({ data }) => ({
          id: 'tenant_2',
          name: data.name,
          slug: data.slug,
          plan: 'FREE',
          status: 'ACTIVE',
        })),
      },
      organizationRole: {
        create: vi.fn().mockImplementation(({ data }) => ({
          id: `role_${data.slug}`,
          name: data.name,
          slug: data.slug,
          isSystem: true,
        })),
      },
      tenantMember: {
        create: vi.fn().mockResolvedValue({ id: 'member_2', role: 'OWNER' }),
      },
      $executeRaw: vi.fn().mockResolvedValue(1),
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new AuthRepository(
      prisma as unknown as PrismaService,
    );

    const created = await repository.createAccountWithWorkspace({
      name: 'Sam',
      email: 'sam@acme.io',
      passwordHash: 'scrypt$salt$hash',
      workspaceName: 'Acme',
      defaultLocale: 'en',
      timezone: 'UTC',
      defaultCurrency: 'USD',
    });

    expect(created?.memberships[0].tenant.slug).toMatch(/^acme-[0-9a-f]{6}$/);
  });

  it('returns null when the email already exists', async () => {
    const tx = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'existing_user' }),
        create: vi.fn(),
      },
    };
    const prisma = {
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const repository = new AuthRepository(
      prisma as unknown as PrismaService,
    );

    await expect(
      repository.createAccountWithWorkspace({
        name: 'Dup',
        email: 'dup@acme.io',
        passwordHash: 'scrypt$salt$hash',
        workspaceName: 'Dup Co',
        defaultLocale: 'en',
        timezone: 'UTC',
        defaultCurrency: 'USD',
      }),
    ).resolves.toBeNull();
    expect(tx.user.create).not.toHaveBeenCalled();
  });
});
