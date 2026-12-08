import { UnauthorizedException } from '@nestjs/common';
import type { PrismaService } from '../database/prisma.service.js';
import { SessionService } from './session.service.js';

function makeSession(overrides: Record<string, unknown> = {}) {
  const now = new Date();
  return {
    id: 'session_1',
    userId: 'user_1',
    deviceLabel: 'Chrome on Windows',
    userAgent: 'Chrome',
    ipAddress: '127.0.0.1',
    lastSeenAt: now,
    createdAt: now,
    expiresAt: new Date(now.getTime() + 60_000),
    revokedAt: null,
    revokedReason: null,
    user: {
      id: 'user_1',
      name: 'Maya Lin',
      email: 'maya@velora.io',
      avatarUrl: null,
      preferredLocale: null,
    },
    ...overrides,
  };
}

describe('SessionService', () => {
  let updateMany: ReturnType<typeof vi.fn>;
  let create: ReturnType<typeof vi.fn>;
  let findUnique: ReturnType<typeof vi.fn>;
  let touch: ReturnType<typeof vi.fn>;
  let service: SessionService;

  beforeEach(() => {
    updateMany = vi.fn().mockResolvedValue({ count: 1 });
    create = vi.fn(async ({ data }) => ({
      id: 'session_new',
      ...data,
      createdAt: new Date(),
      lastSeenAt: new Date(),
    }));
    findUnique = vi.fn();
    touch = vi.fn().mockResolvedValue({});

    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: 'user_1' }]),
      userSession: { updateMany, create },
    };
    const prisma = {
      $transaction: vi.fn(async (operation: (client: typeof tx) => unknown) =>
        operation(tx),
      ),
      userSession: { findUnique, update: touch },
    } as unknown as PrismaService;

    service = new SessionService(prisma);
  });

  it('revokes every older active session before creating a new one', async () => {
    const result = await service.createSession('user_1', {
      ipAddress: '127.0.0.1',
      userAgent: 'Chrome',
      deviceLabel: 'Chrome on Windows',
    });

    expect(updateMany).toHaveBeenCalledWith({
      where: { userId: 'user_1', revokedAt: null },
      data: expect.objectContaining({
        revokedReason: 'SIGNED_IN_ELSEWHERE',
        revokedAt: expect.any(Date),
      }),
    });
    expect(create).toHaveBeenCalledOnce();
    expect(result.replacedExistingSession).toBe(true);
    expect(result.token).toMatch(/^[a-f0-9]{64}$/);
  });

  it('rejects a revoked session from another device', async () => {
    findUnique.mockResolvedValue(
      makeSession({
        revokedAt: new Date(),
        revokedReason: 'SIGNED_IN_ELSEWHERE',
      }),
    );

    await expect(service.resolveToken('stale-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects an expired session', async () => {
    findUnique.mockResolvedValue(
      makeSession({ expiresAt: new Date(Date.now() - 1000) }),
    );

    await expect(service.resolveToken('expired-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('returns the active session user and refreshes stale activity', async () => {
    const stale = new Date(Date.now() - 60 * 60 * 1000);
    findUnique.mockResolvedValue(makeSession({ lastSeenAt: stale }));

    const result = await service.resolveToken('active-token');

    expect(result.user.email).toBe('maya@velora.io');
    expect(result.session.userId).toBe('user_1');
    expect(touch).toHaveBeenCalledWith({
      where: { id: 'session_1' },
      data: { lastSeenAt: expect.any(Date) },
    });
  });
});
