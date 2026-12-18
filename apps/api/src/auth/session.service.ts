import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isBillingReviewer } from '../billing/billing.config.js';
import { isPlatformAdmin } from '../platform-admin/platform-admin.config.js';
import { SESSION_TOUCH_INTERVAL_MS, SESSION_TTL_MS } from './auth.constants.js';
import type {
  AuthRequestMeta,
  AuthSessionDto,
  AuthUserDto,
} from './dto/auth.dto.js';
import { createSessionToken, hashSessionToken } from './session.util.js';

const SESSION_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  preferredLocale: true,
  onboardingCompletedAt: true,
} as const;

type SessionRow = {
  id: string;
  userId: string;
  deviceLabel: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  lastSeenAt: Date;
  createdAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
};

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async createSession(userId: string, meta: AuthRequestMeta) {
    const token = createSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    return this.prisma.$transaction(async (tx) => {
      // Serialize sign-ins for one user so concurrent device sign-ins cannot
      // leave two active sessions behind.
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE`;

      const revoked = await tx.userSession.updateMany({
        where: { userId, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokedReason: 'SIGNED_IN_ELSEWHERE',
        },
      });

      const session = await tx.userSession.create({
        data: {
          userId,
          tokenHash,
          deviceLabel: meta.deviceLabel,
          userAgent: meta.userAgent,
          ipAddress: meta.ipAddress,
          expiresAt,
        },
      });

      return {
        token,
        session,
        replacedExistingSession: revoked.count > 0,
      };
    });
  }

  async resolveToken(rawToken: string): Promise<{
    session: SessionRow;
    user: AuthUserDto;
  }> {
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();

    const session = await this.prisma.userSession.findUnique({
      where: { tokenHash },
      include: {
        user: { select: SESSION_USER_SELECT },
      },
    });

    if (!session) {
      throw new UnauthorizedException('Sign in required');
    }

    if (session.revokedAt) {
      throw new UnauthorizedException(
        session.revokedReason === 'SIGNED_IN_ELSEWHERE'
          ? 'This account was signed in on another device. Sign in again to continue.'
          : 'Your session has ended. Sign in again to continue.',
      );
    }

    if (session.expiresAt.getTime() <= now.getTime()) {
      throw new UnauthorizedException('Your session expired. Sign in again.');
    }

    let lastSeenAt = session.lastSeenAt;
    if (
      now.getTime() - session.lastSeenAt.getTime() >
      SESSION_TOUCH_INTERVAL_MS
    ) {
      await this.prisma.userSession.update({
        where: { id: session.id },
        data: { lastSeenAt: now },
      });
      lastSeenAt = now;
    }

    return {
      session: {
        id: session.id,
        userId: session.userId,
        deviceLabel: session.deviceLabel,
        userAgent: session.userAgent,
        ipAddress: session.ipAddress,
        lastSeenAt,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        revokedAt: session.revokedAt,
        revokedReason: session.revokedReason,
      },
      user: {
        ...session.user,
        isPlatformAdmin: isPlatformAdmin(session.user.email),
        isBillingReviewer: isBillingReviewer(session.user.email),
      },
    };
  }

  revokeToken(rawToken: string, reason: string) {
    return this.prisma.userSession.updateMany({
      where: {
        tokenHash: hashSessionToken(rawToken),
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
  }

  revokeAllForUser(
    userId: string,
    reason: string,
    exceptSessionId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const where: Prisma.UserSessionWhereInput = {
      userId,
      revokedAt: null,
    };
    if (exceptSessionId) {
      where.id = { not: exceptSessionId };
    }

    return (tx ?? this.prisma).userSession.updateMany({
      where,
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
  }

  findActiveForUser(userId: string) {
    return this.prisma.userSession.findFirst({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  toSessionDto(session: SessionRow): AuthSessionDto {
    return {
      id: session.id,
      deviceLabel: session.deviceLabel,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      lastSeenAt: session.lastSeenAt,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    };
  }
}
