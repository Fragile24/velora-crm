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
        upsert: vi.fn().mockResolvedValue({ user }),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue(user),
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
    });

    expect(resolved).toEqual(user);
    expect(tx.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'elena@northstar.io' },
      select: expect.any(Object),
    });
    expect(tx.userOAuthAccount.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          userId: 'user_1',
          provider: 'GOOGLE',
          providerAccountId: 'google-sub-1',
        }),
      }),
    );
  });

  it('returns null when no Velora account uses the provider email', async () => {
    const tx = {
      userOAuthAccount: {
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn(),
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
      }),
    ).resolves.toBeNull();
    expect(tx.userOAuthAccount.upsert).not.toHaveBeenCalled();
  });
});
