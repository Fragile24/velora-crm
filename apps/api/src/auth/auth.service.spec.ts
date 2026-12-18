import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PlatformLaunchService } from '../platform-admin/platform-launch.service.js';
import type { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { hashPassword } from './password.util.js';
import type { SessionService } from './session.service.js';

const REQUEST_META = {
  ipAddress: '127.0.0.1',
  userAgent: 'Vitest',
  deviceLabel: 'Test device',
};

function makeSessionResult() {
  const now = new Date('2026-12-13T09:00:00.000Z');
  return {
    token: 'raw-session-token',
    replacedExistingSession: false,
    session: {
      id: 'sess_1',
      userId: 'user_1',
      deviceLabel: 'Test device',
      userAgent: 'Vitest',
      ipAddress: '127.0.0.1',
      lastSeenAt: now,
      createdAt: now,
      expiresAt: new Date('2026-12-20T09:00:00.000Z'),
      revokedAt: null,
      revokedReason: null,
    },
  };
}

describe('AuthService signUp', () => {
  it('creates an account, provisions a workspace, and issues a session', async () => {
    const createAccountWithWorkspace = vi.fn().mockResolvedValue({
      user: {
        id: 'user_1',
        name: 'Minh Nguyen',
        email: 'minh@acme.vn',
        avatarUrl: null,
        preferredLocale: 'vi',
        onboardingCompletedAt: null,
        passwordHash: 'scrypt$salt$hash',
      },
      memberships: [
        {
          role: 'OWNER',
          organizationRoleId: 'role_owner',
          organizationRole: {
            id: 'role_owner',
            name: 'Owner',
            slug: 'owner',
            isSystem: true,
          },
          tenant: {
            id: 'tenant_1',
            name: 'Công ty Minh',
            slug: 'cong-ty-minh',
            plan: 'FREE',
            status: 'ACTIVE',
          },
        },
      ],
    });
    const createSession = vi.fn().mockResolvedValue(makeSessionResult());
    const toSessionDto = vi.fn((session) => ({
      id: session.id,
      deviceLabel: session.deviceLabel,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      lastSeenAt: session.lastSeenAt,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    }));
    const launchService = {
      isSiteReleased: vi.fn().mockResolvedValue(true),
    };

    const service = new AuthService(
      { createAccountWithWorkspace } as unknown as AuthRepository,
      { createSession, toSessionDto } as unknown as SessionService,
      launchService as unknown as PlatformLaunchService,
    );

    const result = await service.signUp(
      {
        name: '  Minh Nguyen  ',
        email: '  MINH@ACME.VN ',
        password: 'Password1',
        workspaceName: '  Công ty Minh ',
        locale: 'vi',
        timezone: 'Asia/Ho_Chi_Minh',
      },
      REQUEST_META,
    );

    expect(createAccountWithWorkspace).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Minh Nguyen',
        email: 'minh@acme.vn',
        workspaceName: 'Công ty Minh',
        defaultLocale: 'vi',
        timezone: 'Asia/Ho_Chi_Minh',
        defaultCurrency: 'VND',
      }),
    );
    expect(createAccountWithWorkspace.mock.calls[0][0].passwordHash).toMatch(
      /^scrypt\$/,
    );
    expect(createSession).toHaveBeenCalledWith('user_1', REQUEST_META);
    expect(result.token).toBe('raw-session-token');
    expect(result.response.tenantSlug).toBe('cong-ty-minh');
    expect(result.response.user.email).toBe('minh@acme.vn');
    expect(result.response.user.onboardingCompletedAt).toBeNull();
    expect(result.response.workspaces).toHaveLength(1);
    expect(result.response.workspaces[0].role).toBe('OWNER');
  });

  it('rejects duplicate email addresses with ConflictException', async () => {
    const service = new AuthService(
      {
        createAccountWithWorkspace: vi.fn().mockResolvedValue(null),
      } as unknown as AuthRepository,
      {} as unknown as SessionService,
    );

    await expect(
      service.signUp(
        {
          name: 'Maya Lin',
          email: 'maya@velora.io',
          password: 'Password1',
          workspaceName: 'Velora',
        },
        REQUEST_META,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('validates required fields and password rules', async () => {
    const service = new AuthService(
      {} as unknown as AuthRepository,
      {} as unknown as SessionService,
    );

    await expect(
      service.signUp(
        {
          name: '  ',
          email: 'maya@velora.io',
          password: 'Password1',
          workspaceName: 'Velora',
        },
        REQUEST_META,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.signUp(
        {
          name: 'Maya',
          email: 'not-an-email',
          password: 'Password1',
          workspaceName: 'Velora',
        },
        REQUEST_META,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.signUp(
        {
          name: 'Maya',
          email: 'maya@velora.io',
          password: 'short',
          workspaceName: 'Velora',
        },
        REQUEST_META,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.signUp(
        {
          name: 'Maya',
          email: 'maya@velora.io',
          password: 'Password1',
          workspaceName: '',
        },
        REQUEST_META,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks public registration when site launch switch is off', async () => {
    const launchService = {
      isSiteReleased: vi.fn().mockResolvedValue(false),
    };
    const createAccountWithWorkspace = vi.fn();
    const service = new AuthService(
      { createAccountWithWorkspace } as unknown as AuthRepository,
      {} as unknown as SessionService,
      launchService as unknown as PlatformLaunchService,
    );

    await expect(
      service.signUp(
        {
          name: 'Maya',
          email: 'newuser@example.com',
          password: 'Password1',
          workspaceName: 'Example Co',
        },
        REQUEST_META,
      ),
    ).rejects.toThrow(ServiceUnavailableException);
    expect(createAccountWithWorkspace).not.toHaveBeenCalled();
  });

  it('falls back to en/UTC/USD for unsupported locale or timezone', async () => {
    const createAccountWithWorkspace = vi.fn().mockResolvedValue({
      user: {
        id: 'user_2',
        name: 'Alex',
        email: 'alex@example.com',
        avatarUrl: null,
        preferredLocale: 'en',
        onboardingCompletedAt: null,
        passwordHash: 'scrypt$salt$hash',
      },
      memberships: [
        {
          role: 'OWNER',
          organizationRoleId: 'role_owner',
          organizationRole: {
            id: 'role_owner',
            name: 'Owner',
            slug: 'owner',
            isSystem: true,
          },
          tenant: {
            id: 'tenant_2',
            name: 'Alex Corp',
            slug: 'alex-corp',
            plan: 'FREE',
            status: 'ACTIVE',
          },
        },
      ],
    });
    const service = new AuthService(
      { createAccountWithWorkspace } as unknown as AuthRepository,
      {
        createSession: vi.fn().mockResolvedValue(makeSessionResult()),
        toSessionDto: vi.fn((session) => session),
      } as unknown as SessionService,
    );

    await service.signUp(
      {
        name: 'Alex',
        email: 'alex@example.com',
        password: 'Password1',
        workspaceName: 'Alex Corp',
        locale: 'xx',
        timezone: 'Not/A_Timezone',
      },
      REQUEST_META,
    );

    expect(createAccountWithWorkspace).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultLocale: 'en',
        timezone: 'UTC',
        defaultCurrency: 'USD',
      }),
    );
  });

  it('rejects self-registration for platform admin and billing reviewer emails', async () => {
    const originalAdmins = process.env.PLATFORM_ADMIN_EMAILS;
    const originalBilling = process.env.BILLING_ADMIN_EMAILS;
    process.env.PLATFORM_ADMIN_EMAILS = 'admin@velora.io';
    process.env.BILLING_ADMIN_EMAILS = 'billing@velora.io';
    try {
      const createAccountWithWorkspace = vi.fn();
      const service = new AuthService(
        { createAccountWithWorkspace } as unknown as AuthRepository,
        {} as unknown as SessionService,
      );

      for (const email of ['admin@velora.io', 'billing@velora.io']) {
        await expect(
          service.signUp(
            {
              name: 'Ops',
              email,
              password: 'Password1',
              workspaceName: 'Velora',
            },
            REQUEST_META,
          ),
        ).rejects.toThrow(ForbiddenException);
      }
      expect(createAccountWithWorkspace).not.toHaveBeenCalled();
    } finally {
      if (originalAdmins === undefined) delete process.env.PLATFORM_ADMIN_EMAILS;
      else process.env.PLATFORM_ADMIN_EMAILS = originalAdmins;
      if (originalBilling === undefined)
        delete process.env.BILLING_ADMIN_EMAILS;
      else process.env.BILLING_ADMIN_EMAILS = originalBilling;
    }
  });
});

describe('AuthService signIn', () => {
  function signInService(params: {
    email: string;
    memberships: unknown[];
  }) {
    const findUserForSignIn = vi.fn().mockResolvedValue({
      user: {
        id: 'user_1',
        name: 'Minh Nguyen',
        email: params.email,
        avatarUrl: null,
        preferredLocale: 'en',
        onboardingCompletedAt: null,
        passwordHash: hashPassword('Password1'),
      },
      memberships: params.memberships,
    });
    const createSession = vi.fn().mockResolvedValue(makeSessionResult());
    const toSessionDto = vi.fn((session) => ({
      id: session.id,
      deviceLabel: session.deviceLabel,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      lastSeenAt: session.lastSeenAt,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    }));
    const service = new AuthService(
      { findUserForSignIn } as unknown as AuthRepository,
      { createSession, toSessionDto } as unknown as SessionService,
    );
    return { service, createSession };
  }

  it('allows platform admins to sign in with zero active workspaces', async () => {
    const originalAdmins = process.env.PLATFORM_ADMIN_EMAILS;
    process.env.PLATFORM_ADMIN_EMAILS = 'admin@velora.io';
    try {
      const { service, createSession } = signInService({
        email: 'admin@velora.io',
        memberships: [],
      });

      const result = await service.signIn(
        { email: 'admin@velora.io', password: 'Password1' },
        REQUEST_META,
      );

      expect(createSession).toHaveBeenCalledWith('user_1', REQUEST_META);
      expect(result.token).toBe('raw-session-token');
      expect(result.response.tenantSlug).toBe('');
      expect(result.response.workspaces).toEqual([]);
      expect(result.response.user.email).toBe('admin@velora.io');
      expect(result.response.user.isPlatformAdmin).toBe(true);
    } finally {
      if (originalAdmins === undefined) delete process.env.PLATFORM_ADMIN_EMAILS;
      else process.env.PLATFORM_ADMIN_EMAILS = originalAdmins;
    }
  });

  it('still rejects regular users with zero active workspaces', async () => {
    const { service, createSession } = signInService({
      email: 'regular@example.com',
      memberships: [],
    });

    await expect(
      service.signIn(
        { email: 'regular@example.com', password: 'Password1' },
        REQUEST_META,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(createSession).not.toHaveBeenCalled();
  });

  it('includes workspace locale, timezone, currency, and formatting settings', async () => {
    const { service } = signInService({
      email: 'minh@acme.vn',
      memberships: [
        {
          role: 'OWNER',
          organizationRoleId: 'role_owner',
          organizationRole: {
            id: 'role_owner',
            name: 'Owner',
            slug: 'owner',
            isSystem: true,
          },
          tenant: {
            id: 'tenant_1',
            name: 'Công ty Minh',
            slug: 'cong-ty-minh',
            plan: 'PRO',
            status: 'ACTIVE',
            defaultLocale: 'vi',
            timezone: 'Asia/Ho_Chi_Minh',
            defaultCurrency: 'VND',
            dateFormat: 'DD/MM/YYYY',
            timeFormat: '12h',
            weekStartsOn: 0,
            fiscalYearStartMonth: 4,
          },
        },
      ],
    });

    const result = await service.signIn(
      { email: 'minh@acme.vn', password: 'Password1' },
      REQUEST_META,
    );

    expect(result.response.workspaces[0]).toEqual(
      expect.objectContaining({
        defaultLocale: 'vi',
        timezone: 'Asia/Ho_Chi_Minh',
        defaultCurrency: 'VND',
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '12h',
        weekStartsOn: 0,
        fiscalYearStartMonth: 4,
      }),
    );
  });
});
